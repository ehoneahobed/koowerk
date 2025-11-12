"use client";

import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { deleteMedia } from "@/actions/cms/media";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type MediaItem = {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  alt?: string | null;
};

type MediaGalleryProps = {
  media: MediaItem[];
  onSelect?: (media: MediaItem) => void;
  onDelete?: () => void;
  selectable?: boolean;
};

export function MediaGallery({
  media,
  onSelect,
  onDelete,
  selectable = false,
}: MediaGalleryProps) {
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setIsDeleting(id);
    try {
      const result = await deleteMedia(id);
      if (result.success) {
        toast.success("Media deleted successfully");
        onDelete?.();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to delete media");
    } finally {
      setIsDeleting(null);
      setDeleteDialogOpen(null);
    }
  };

  const isImage = (mimeType: string) => mimeType.startsWith("image/");

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {media.map((item) => {
          const content = (
            <>
              {isImage(item.mimeType) ? (
                <Image
                  alt={item.alt || item.filename}
                  className="object-cover"
                  fill
                  src={item.url}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-muted">
                  <p className="text-muted-foreground text-xs">
                    {item.mimeType.split("/")[1]?.toUpperCase() || "FILE"}
                  </p>
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20">
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                  {!selectable && (
                    <AlertDialog
                      onOpenChange={(open) => {
                        if (open) {
                          setDeleteDialogOpen(item.id);
                        } else {
                          setDeleteDialogOpen(null);
                        }
                      }}
                      open={deleteDialogOpen === item.id}
                    >
                      <AlertDialogTrigger asChild>
                        <Button
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                          size="icon"
                          type="button"
                          variant="destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently
                            delete the media file "{item.filename}".
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            disabled={isDeleting === item.id}
                            onClick={() => {
                              handleDelete(item.id);
                            }}
                          >
                            {isDeleting === item.id ? "Deleting..." : "Delete"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </>
          );

          if (selectable) {
            return (
              <button
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-lg border",
                  "cursor-pointer hover:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                )}
                key={item.id}
                onClick={() => {
                  setSelectedMedia(item);
                  onSelect?.(item);
                }}
                type="button"
              >
                {content}
              </button>
            );
          }

          return (
            <div
              className="group relative aspect-square overflow-hidden rounded-lg border"
              key={item.id}
            >
              {content}
            </div>
          );
        })}
      </div>
      {media.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No media files found
        </div>
      )}
      {selectedMedia && selectable && (
        <Dialog
          onOpenChange={() => setSelectedMedia(null)}
          open={!!selectedMedia}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedMedia.filename}</DialogTitle>
            </DialogHeader>
            {isImage(selectedMedia.mimeType) && (
              <div className="relative aspect-video w-full">
                <Image
                  alt={selectedMedia.alt || selectedMedia.filename}
                  className="object-contain"
                  fill
                  src={selectedMedia.url}
                />
              </div>
            )}
            <div className="space-y-2">
              <p className="text-sm">
                <strong>URL:</strong> {selectedMedia.url}
              </p>
              <p className="text-sm">
                <strong>Size:</strong> {(selectedMedia.size / 1024).toFixed(2)}{" "}
                KB
              </p>
              <p className="text-sm">
                <strong>Type:</strong> {selectedMedia.mimeType}
              </p>
            </div>
            <Button
              onClick={() => {
                onSelect?.(selectedMedia);
                setSelectedMedia(null);
              }}
            >
              Use This Media
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
