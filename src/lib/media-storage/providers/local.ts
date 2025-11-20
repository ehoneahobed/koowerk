/**
 * Local File Storage Provider
 *
 * Handles file uploads to the local filesystem (public/uploads directory)
 * This is the default fallback provider when no cloud storage is configured.
 */

import { existsSync } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  DeleteResult,
  MediaStorageProvider,
  UploadResult,
} from "../index";

const LEADING_SLASH_REGEX = /^\//;

export class LocalStorageProvider implements MediaStorageProvider {
  /**
   * Upload a file to local storage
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

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = originalFilename.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filename = `${timestamp}-${sanitizedName}`;

    // Create directory structure: public/uploads/YYYY/MM
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const uploadDir = join(
      process.cwd(),
      "public",
      "uploads",
      String(year),
      month
    );

    // Create directory if it doesn't exist
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Save file
    const filePath = join(uploadDir, filename);
    await writeFile(filePath, buffer);

    // Generate URL
    const url = `/uploads/${year}/${month}/${filename}`;

    return {
      url,
      filename: originalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Delete a file from local storage
   */
  async delete(url: string): Promise<DeleteResult> {
    try {
      // Remove leading slash and convert to file path
      const filePath = join(
        process.cwd(),
        "public",
        url.replace(LEADING_SLASH_REGEX, "")
      );

      if (existsSync(filePath)) {
        await unlink(filePath);
        return { success: true };
      }

      return { success: false, error: "File not found" };
    } catch (error) {
      console.error("Error deleting local file:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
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
