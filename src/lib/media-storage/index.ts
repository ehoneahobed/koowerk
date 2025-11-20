/**
 * Media Storage Provider Interface
 *
 * Defines a unified interface for all media storage providers (local and cloud)
 * to enable seamless switching between storage backends.
 */

export type UploadResult = {
  url: string;
  filename: string;
  size: number;
  mimeType: string;
};

export type DeleteResult = {
  success: boolean;
  error?: string;
};

/**
 * Type that all media storage providers must implement
 */
export type MediaStorageProvider = {
  /**
   * Upload a file to the storage provider
   * @param file - The file to upload
   * @param options - Optional upload options (alt text, folder, etc.)
   * @returns Promise resolving to upload result with URL and metadata
   */
  upload(
    file: File | Buffer,
    options?: {
      filename?: string;
      alt?: string;
      folder?: string;
    }
  ): Promise<UploadResult>;

  /**
   * Delete a file from the storage provider
   * @param url - The URL or identifier of the file to delete
   * @returns Promise resolving to delete result
   */
  delete(url: string): Promise<DeleteResult>;
};

/**
 * Get the active media storage provider based on user's enabled integrations
 * Falls back to local storage if no cloud provider is enabled
 *
 * @param userId - The user ID to check integrations for
 * @returns Promise resolving to the active media storage provider
 */
export async function getMediaStorageProvider(
  userId: string
): Promise<MediaStorageProvider> {
  const { prisma } = await import("@/lib/prisma");
  const { LocalStorageProvider } = await import("./providers/local");

  // Check for enabled media storage integrations
  const mediaStorageProviders: string[] = [
    "uploadthing",
    "uploadcare",
    "imagekit",
    "cloudinary",
  ];

  const integrations = await prisma.integration.findMany({
    where: {
      userId,
      provider: { in: mediaStorageProviders },
      enabled: true,
    },
    orderBy: { updatedAt: "desc" }, // Use most recently updated as active
  });

  // If no cloud provider is enabled, use local storage
  if (integrations.length === 0) {
    return new LocalStorageProvider();
  }

  // Use the first enabled integration (most recently updated)
  const activeIntegration = integrations[0];

  try {
    switch (activeIntegration.provider) {
      case "uploadthing": {
        const { UploadThingProvider } = await import("./providers/uploadthing");
        return new UploadThingProvider(activeIntegration);
      }
      case "uploadcare": {
        const { UploadcareProvider } = await import("./providers/uploadcare");
        return new UploadcareProvider(activeIntegration);
      }
      case "imagekit": {
        const { ImageKitProvider } = await import("./providers/imagekit");
        return new ImageKitProvider(activeIntegration);
      }
      case "cloudinary": {
        const { CloudinaryProvider } = await import("./providers/cloudinary");
        return new CloudinaryProvider(activeIntegration);
      }
      default:
        return new LocalStorageProvider();
    }
  } catch (error) {
    console.error(
      `Error initializing ${activeIntegration.provider} provider:`,
      error
    );
    // Fallback to local storage on error
    return new LocalStorageProvider();
  }
}
