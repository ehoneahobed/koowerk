import { type NextRequest, NextResponse } from "next/server";
import { createMedia } from "@/actions/cms/media";
import { getSession } from "@/actions/get-session";
import { getMediaStorageProvider } from "@/lib/media-storage";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "video/mp4",
  "video/webm",
];

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds 10MB limit" },
        { status: 400 }
      );
    }

    // Validate MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "File type not allowed" },
        { status: 400 }
      );
    }

    // Get the active media storage provider
    const storageProvider = await getMediaStorageProvider(session.user.id);

    // Upload file using the storage provider
    const uploadResult = await storageProvider.upload(file, {
      filename: file.name,
      alt: formData.get("alt")?.toString() || undefined,
    });

    // Create media record
    const result = await createMedia({
      filename: uploadResult.filename,
      url: uploadResult.url,
      mimeType: uploadResult.mimeType,
      size: uploadResult.size,
      alt: formData.get("alt")?.toString() || null,
    });

    if (!result.success) {
      // Attempt to clean up uploaded file if database insert fails
      try {
        await storageProvider.delete(uploadResult.url);
      } catch {
        // Ignore cleanup errors
      }
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({
      data: {
        id: result.data.id,
        url: uploadResult.url,
        filename: uploadResult.filename,
        mimeType: uploadResult.mimeType,
        size: uploadResult.size,
      },
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to upload file",
      },
      { status: 500 }
    );
  }
}
