"use client";

import { Video, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type JitsiRoomProps = {
  podId: string;
};

export function JitsiRoom({ podId }: JitsiRoomProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Video Room</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-muted-foreground text-sm">
            Join a video coworking session with your pod members
          </p>
          <Button onClick={() => setIsOpen(true)}>
            <Video className="mr-2 h-4 w-4" />
            Join Video Room
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex h-[600px] flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Video Room</CardTitle>
        <Button onClick={() => setIsOpen(false)} size="icon" variant="ghost">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="min-h-0 flex-1">
        <iframe
          allow="camera; microphone; fullscreen; speaker; display-capture"
          className="h-full w-full rounded-lg"
          src={`https://meet.jit.si/${podId}`}
          title="Jitsi Video Room"
        />
      </CardContent>
    </Card>
  );
}
