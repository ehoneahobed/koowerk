"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MediaGallery } from "@/components/cms/media-gallery";
import { MediaUpload } from "@/components/cms/media-upload";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMedia } from "@/hooks/use-cms-queries";

export default function MediaPage() {
  const [activeTab, setActiveTab] = useState("gallery");
  const queryClient = useQueryClient();
  const { data: mediaResult, isLoading } = useMedia({ limit: 100 });
  const media = mediaResult?.media ?? [];

  const handleUploadComplete = (_data: {
    id: string;
    url: string;
    filename: string;
    mimeType: string;
    size: number;
  }) => {
    // Invalidate and refetch media list to get full media object with all fields
    queryClient.invalidateQueries({ queryKey: ["media"] });
    setActiveTab("gallery");
  };

  const handleDelete = () => {
    // Invalidate and refetch media list after deletion
    queryClient.invalidateQueries({ queryKey: ["media"] });
  };

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Media Library</h1>

      <Tabs onValueChange={setActiveTab} value={activeTab}>
        <TabsList>
          <TabsTrigger value="gallery">Gallery</TabsTrigger>
          <TabsTrigger value="upload">Upload</TabsTrigger>
        </TabsList>
        <TabsContent value="gallery">
          {isLoading ? (
            <div className="py-12 text-center text-muted-foreground">
              Loading...
            </div>
          ) : (
            <MediaGallery media={media} onDelete={handleDelete} />
          )}
        </TabsContent>
        <TabsContent value="upload">
          <MediaUpload onUploadComplete={handleUploadComplete} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
