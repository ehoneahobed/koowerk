/**
 * Uploadcare Storage Provider
 *
 * Handles file uploads using Uploadcare's API
 * Requires public key and secret key
 */

import type { Integration } from "@/actions/integrations";
import type {
  DeleteResult,
  MediaStorageProvider,
  UploadResult,
} from "../index";

const UPLOADCARE_URL_REGEX = /ucarecdn\.com\/([^/]+)/;

export class UploadcareProvider implements MediaStorageProvider {
  private readonly publicKey: string;
  private readonly secretKey: string;
  private readonly baseUrl: string;

  constructor(integration: Integration) {
    const config = (integration.config as Record<string, unknown>) || {};
    this.publicKey = (config.publicKey as string) || integration.apiKey || "";
    this.secretKey = (config.secretKey as string) || "";

    if (!(this.publicKey && this.secretKey)) {
      throw new Error("Uploadcare public key and secret key are required");
    }

    this.baseUrl = "https://upload.uploadcare.com";
  }

  /**
   * Upload a file to Uploadcare
   */
  async upload(
    file: File | Buffer,
    options?: {
      filename?: string;
      alt?: string;
      folder?: string;
    }
  ): Promise<UploadResult> {
    // Convert File to Buffer if needed
    let buffer: Buffer;
    let mimeType: string;
    let originalFilename: string;

    if (file instanceof File) {
      const bytes = await file.arrayBuffer();
      buffer = Buffer.from(bytes);
      mimeType = file.type;
      originalFilename = file.name;
    } else {
      buffer = file;
      mimeType = options?.filename
        ? this.getMimeTypeFromFilename(options.filename)
        : "application/octet-stream";
      originalFilename = options?.filename || "file";
    }

    // Step 1: Get upload URL
    const uploadUrlResponse = await fetch(
      `${this.baseUrl}/base/?pub_key=${this.publicKey}`,
      {
        method: "GET",
      }
    );

    if (!uploadUrlResponse.ok) {
      throw new Error("Failed to get Uploadcare upload URL");
    }

    const uploadData = await uploadUrlResponse.json();

    // Step 2: Upload file to Uploadcare
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    formData.append("file", blob, originalFilename);
    formData.append("UPLOADCARE_PUB_KEY", this.publicKey);
    formData.append("UPLOADCARE_STORE", "1");

    const uploadResponse = await fetch(uploadData.url, {
      method: "POST",
      body: formData,
    });

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      throw new Error(`Uploadcare upload failed: ${error}`);
    }

    const uploadResult = await uploadResponse.json();
    const fileId = uploadResult.file || uploadResult.uuid;

    if (!fileId) {
      throw new Error("Failed to get file ID from Uploadcare");
    }

    // Construct CDN URL
    const url = `https://ucarecdn.com/${fileId}/`;

    return {
      url,
      filename: originalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Delete a file from Uploadcare
   */
  async delete(url: string): Promise<DeleteResult> {
    try {
      // Extract file ID from URL
      const fileId = this.extractFileIdFromUrl(url);

      if (!fileId) {
        return { success: false, error: "Invalid Uploadcare URL" };
      }

      // Uploadcare delete requires signature
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = await this.generateSignature(fileId, timestamp);

      const response = await fetch(`${this.baseUrl}/files/${fileId}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Uploadcare ${this.publicKey}:${signature}`,
        },
      });

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          error: error || "Failed to delete file from Uploadcare",
        };
      }

      return { success: true };
    } catch (error) {
      console.error("Error deleting file from Uploadcare:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
    }
  }

  /**
   * Extract file ID from Uploadcare URL
   */
  private extractFileIdFromUrl(url: string): string | null {
    try {
      // URL format: https://ucarecdn.com/{fileId}/
      const match = url.match(UPLOADCARE_URL_REGEX);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  /**
   * Generate signature for Uploadcare API requests
   */
  private async generateSignature(
    fileId: string,
    timestamp: number
  ): Promise<string> {
    // Simple signature generation (HMAC-SHA256)
    const crypto = await import("node:crypto");
    const message = `${this.secretKey}${fileId}${timestamp}`;
    return crypto.createHash("sha256").update(message).digest("hex");
  }

  /**
   * Get MIME type from filename extension
   */
  private getMimeTypeFromFilename(filename: string): string {
    const ext = filename.split(".").pop()?.toLowerCase();
    const mimeTypes: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
      pdf: "application/pdf",
      mp4: "video/mp4",
      webm: "video/webm",
    };
    return mimeTypes[ext || ""] || "application/octet-stream";
  }
}
