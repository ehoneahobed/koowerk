/**
 * ImageKit Storage Provider
 *
 * Handles file uploads using ImageKit's API
 * Requires public key, private key, and URL endpoint
 */

import type { Integration } from "@/actions/integrations";
import type {
  DeleteResult,
  MediaStorageProvider,
  UploadResult,
} from "../index";

export class ImageKitProvider implements MediaStorageProvider {
  private readonly publicKey: string;
  private readonly privateKey: string;
  private readonly urlEndpoint: string;
  private readonly baseUrl: string;

  constructor(integration: Integration) {
    const config = (integration.config as Record<string, unknown>) || {};
    this.publicKey = (config.publicKey as string) || integration.apiKey || "";
    this.privateKey = config.privateKey as string;
    this.urlEndpoint = config.urlEndpoint as string;

    if (!(this.publicKey && this.privateKey && this.urlEndpoint)) {
      throw new Error(
        "ImageKit public key, private key, and URL endpoint are required"
      );
    }

    this.baseUrl = "https://upload.imagekit.io/api/v1";
  }

  /**
   * Upload a file to ImageKit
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

    // Generate authentication token
    const token = await this.generateToken(originalFilename);

    // Create form data
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    formData.append("file", blob, originalFilename);
    formData.append("publicKey", this.publicKey);
    formData.append("signature", token.signature);
    formData.append("expire", token.expire.toString());
    formData.append("token", token.token);

    if (options?.folder) {
      formData.append("folder", options.folder);
    }

    // Upload to ImageKit
    const response = await fetch(`${this.baseUrl}/files/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `ImageKit upload failed: ${response.statusText}`
      );
    }

    const result = await response.json();

    return {
      url: result.url || "",
      filename: originalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Delete a file from ImageKit
   */
  async delete(url: string): Promise<DeleteResult> {
    try {
      // Extract file ID from URL
      const fileId = this.extractFileIdFromUrl(url);

      if (!fileId) {
        return { success: false, error: "Invalid ImageKit URL" };
      }

      // Generate authentication
      const auth = await this.generateDeleteAuth(fileId);

      const response = await fetch(`${this.baseUrl}/files/${fileId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return {
          success: false,
          error: error.message || "Failed to delete file from ImageKit",
        };
      }

      return { success: true };
    } catch (error) {
      console.error("Error deleting file from ImageKit:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
    }
  }

  /**
   * Generate authentication token for upload
   */
  private async generateToken(filename: string): Promise<{
    token: string;
    signature: string;
    expire: number;
  }> {
    const crypto = await import("node:crypto");
    const expire = Math.floor(Date.now() / 1000) + 3600; // 1 hour expiry

    const token = JSON.stringify({
      token: crypto.randomBytes(16).toString("hex"),
      expire,
      filename,
    });

    const signature = crypto
      .createHmac("sha1", Buffer.from(this.privateKey, "hex"))
      .update(token)
      .digest("hex");

    return {
      token,
      signature,
      expire,
    };
  }

  /**
   * Generate authentication for delete request
   */
  private async generateDeleteAuth(fileId: string): Promise<string> {
    const crypto = await import("node:crypto");
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHmac("sha1", this.privateKey)
      .update(`${fileId}${timestamp}`)
      .digest("hex");

    const authString = `${this.publicKey}:${signature}:${timestamp}`;
    return Buffer.from(authString).toString("base64");
  }

  /**
   * Extract file ID from ImageKit URL
   */
  private extractFileIdFromUrl(url: string): string | null {
    try {
      // ImageKit URLs typically contain file ID in the path
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split("/");
      // Usually the file ID is the last part before any transformations
      return pathParts.at(-1) || null;
    } catch {
      return null;
    }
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
