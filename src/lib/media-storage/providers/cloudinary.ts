/**
 * Cloudinary Storage Provider
 *
 * Handles file uploads using Cloudinary's API
 * Requires cloud name, API key, and API secret
 */

import type { Integration } from "@/actions/integrations";
import type {
  DeleteResult,
  MediaStorageProvider,
  UploadResult,
} from "../index";

const CLOUDINARY_URL_REGEX = /\/upload\/(?:v\d+\/)?([^.]+)/;

export class CloudinaryProvider implements MediaStorageProvider {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly baseUrl: string;

  constructor(integration: Integration) {
    const config = (integration.config as Record<string, unknown>) || {};
    this.cloudName = config.cloudName as string;
    this.apiKey = (config.apiKey as string) || integration.apiKey || "";
    this.apiSecret = config.apiSecret as string;

    if (!(this.cloudName && this.apiKey && this.apiSecret)) {
      throw new Error(
        "Cloudinary cloud name, API key, and API secret are required"
      );
    }

    this.baseUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}`;
  }

  /**
   * Upload a file to Cloudinary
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

    // Generate signature
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await this.generateSignature(timestamp, options?.folder);

    // Create form data
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    formData.append("file", blob, originalFilename);
    formData.append("api_key", this.apiKey);
    formData.append("timestamp", timestamp.toString());
    formData.append("signature", signature);

    if (options?.folder) {
      formData.append("folder", options.folder);
    }

    // Upload to Cloudinary
    const response = await fetch(`${this.baseUrl}/image/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.error?.message ||
          `Cloudinary upload failed: ${response.statusText}`
      );
    }

    const result = await response.json();

    return {
      url: result.secure_url || result.url || "",
      filename: originalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Delete a file from Cloudinary
   */
  async delete(url: string): Promise<DeleteResult> {
    try {
      // Extract public ID from URL
      const publicId = this.extractPublicIdFromUrl(url);

      if (!publicId) {
        return { success: false, error: "Invalid Cloudinary URL" };
      }

      // Generate signature
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = await this.generateDeleteSignature(publicId, timestamp);

      const response = await fetch(`${this.baseUrl}/image/destroy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          public_id: publicId,
          api_key: this.apiKey,
          timestamp,
          signature,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return {
          success: false,
          error:
            error.error?.message || "Failed to delete file from Cloudinary",
        };
      }

      return { success: true };
    } catch (error) {
      console.error("Error deleting file from Cloudinary:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
    }
  }

  /**
   * Generate signature for upload
   */
  private async generateSignature(
    timestamp: number,
    folder?: string
  ): Promise<string> {
    const crypto = await import("node:crypto");
    const params: string[] = [`timestamp=${timestamp}`];

    if (folder) {
      params.push(`folder=${folder}`);
    }

    const paramsString = params.sort().join("&");
    const stringToSign = `${paramsString}${this.apiSecret}`;

    return crypto.createHash("sha1").update(stringToSign).digest("hex");
  }

  /**
   * Generate signature for delete
   */
  private async generateDeleteSignature(
    publicId: string,
    timestamp: number
  ): Promise<string> {
    const crypto = await import("node:crypto");
    const stringToSign = `public_id=${publicId}&timestamp=${timestamp}${this.apiSecret}`;
    return crypto.createHash("sha1").update(stringToSign).digest("hex");
  }

  /**
   * Extract public ID from Cloudinary URL
   */
  private extractPublicIdFromUrl(url: string): string | null {
    try {
      // Cloudinary URLs format: https://res.cloudinary.com/{cloudName}/image/upload/{publicId}.{ext}
      const match = url.match(CLOUDINARY_URL_REGEX);
      return match ? match[1] : null;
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
