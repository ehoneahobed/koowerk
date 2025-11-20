/**
 * UploadThing Storage Provider
 *
 * Handles file uploads using UploadThing's API
 * Requires API key and optional endpoint configuration
 */

import type { Integration } from "@/actions/integrations";
import type {
  DeleteResult,
  MediaStorageProvider,
  UploadResult,
} from "../index";

export class UploadThingProvider implements MediaStorageProvider {
  private readonly apiKey: string;
  private readonly endpoint?: string;
  private readonly baseUrl: string;

  constructor(integration: Integration) {
    if (!integration.apiKey) {
      throw new Error("UploadThing API key is required");
    }
    this.apiKey = integration.apiKey;
    const config = (integration.config as Record<string, unknown>) || {};
    this.endpoint = config.endpoint as string | undefined;
    this.baseUrl = "https://uploadthing.com";
  }

  /**
   * Upload a file to UploadThing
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

    // Create form data for UploadThing API
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    formData.append("file", blob, originalFilename);

    if (options?.folder) {
      formData.append("folder", options.folder);
    }

    // Upload to UploadThing
    const uploadUrl = this.endpoint
      ? `${this.baseUrl}/api/upload/${this.endpoint}`
      : `${this.baseUrl}/api/upload`;

    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "X-Uploadthing-Api-Key": this.apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `UploadThing upload failed: ${response.statusText}`
      );
    }

    const result = await response.json();

    return {
      url: result.url || result.data?.url || "",
      filename: originalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Delete a file from UploadThing
   */
  async delete(url: string): Promise<DeleteResult> {
    try {
      // Extract file key from URL
      const fileKey = this.extractFileKeyFromUrl(url);

      if (!fileKey) {
        return { success: false, error: "Invalid UploadThing URL" };
      }

      const response = await fetch(`${this.baseUrl}/api/deleteFile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Uploadthing-Api-Key": this.apiKey,
        },
        body: JSON.stringify({ fileKey }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return {
          success: false,
          error: error.message || "Failed to delete file from UploadThing",
        };
      }

      return { success: true };
    } catch (error) {
      console.error("Error deleting file from UploadThing:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
    }
  }

  /**
   * Extract file key from UploadThing URL
   */
  private extractFileKeyFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split("/");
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
