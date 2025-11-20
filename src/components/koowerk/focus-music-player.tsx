"use client";

import {
  ChevronDown,
  ChevronUp,
  Edit,
  ExternalLink,
  Music,
  Pause,
  Play,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { updatePodSettings } from "@/actions/koowerk/pods";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useMusic } from "@/providers/music-provider";

type FocusMusicPlayerProps = {
  musicUrl: string;
  podId?: string;
  isOwner?: boolean;
  onMusicChanged?: () => void;
  sessionId?: string; // ID of the current session/flow instance
  sessionType?: "focus-session" | "flow-instance"; // Type of session
};

// Regex patterns for URL parsing (moved to top level for performance)
const YOUTUBE_PATTERNS_MUSIC = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]+)/,
] as const;

const SPOTIFY_PATTERNS_MUSIC = [
  /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/,
  /spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/,
] as const;

/**
 * Converts YouTube URLs to embed format
 */
function getYouTubeEmbedUrl(url: string): string | null {
  for (const pattern of YOUTUBE_PATTERNS_MUSIC) {
    const match = url.match(pattern);
    if (match?.[1]) {
      return `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0`;
    }
  }
  return null;
}

/**
 * Converts Spotify URLs to embed format
 */
function getSpotifyEmbedUrl(url: string): string | null {
  for (const pattern of SPOTIFY_PATTERNS_MUSIC) {
    const match = url.match(pattern);
    if (match?.[1] && match[2]) {
      return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
    }
  }

  return null;
}

/**
 * Component that displays an embedded music player for focus sessions.
 * Supports YouTube and Spotify embeds, with fallback to external link.
 * Music continues playing even when navigating away from the session.
 */
export function FocusMusicPlayer({
  musicUrl,
  podId,
  isOwner = false,
  onMusicChanged,
  sessionId,
  sessionType = "focus-session",
}: FocusMusicPlayerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newMusicUrl, setNewMusicUrl] = useState(musicUrl);
  const [isUpdating, setIsUpdating] = useState(false);
  const router = useRouter();
  const { musicState, setMusic, togglePlayPause, stopMusic } = useMusic();

  // Update global music state when musicUrl or sessionId changes
  useEffect(() => {
    if (musicUrl && musicUrl.trim() !== "" && sessionId) {
      // Only update if this is a new session or URL changed
      if (
        musicState.sessionId !== sessionId ||
        musicState.musicUrl !== musicUrl
      ) {
        setMusic(musicUrl, sessionId, sessionType);
      }
    } else if (
      (!musicUrl || musicUrl.trim() === "") &&
      musicState.sessionId === sessionId
    ) {
      // Only stop if this is the currently playing session
      stopMusic();
    }
  }, [
    musicUrl,
    sessionId,
    sessionType,
    setMusic,
    stopMusic,
    musicState.sessionId,
    musicState.musicUrl,
  ]);

  // Cleanup: stop music when component unmounts if this was the active session
  useEffect(() => {
    return () => {
      if (musicState.sessionId === sessionId) {
        // Don't stop on unmount - let it keep playing across navigation
        // Only stop when session actually ends
      }
    };
  }, [sessionId, musicState.sessionId]);

  const youtubeEmbedUrl = musicUrl ? getYouTubeEmbedUrl(musicUrl) : null;
  const spotifyEmbedUrl = musicUrl ? getSpotifyEmbedUrl(musicUrl) : null;
  const isEmbeddable = youtubeEmbedUrl || spotifyEmbedUrl;
  const hasMusic = musicUrl && musicUrl.trim() !== "";
  const isCurrentSession =
    musicState.musicUrl && musicState.sessionId === sessionId;

  function handleOpenExternal() {
    window.open(musicUrl, "_blank", "noopener,noreferrer");
  }

  function handlePlayPauseClick() {
    // If music isn't set for this session yet, set it first
    if (!musicState.musicUrl || musicState.sessionId !== sessionId) {
      setMusic(musicUrl, sessionId || "", sessionType);
    } else {
      // Otherwise toggle play/pause
      togglePlayPause();
    }
  }

  function getPlayButtonTitle(): string {
    if (!musicState.musicUrl || musicState.sessionId !== sessionId) {
      return "Start music";
    }
    return musicState.isPlaying ? "Pause music" : "Play music";
  }

  function getPlayButtonVariant() {
    return isCurrentSession && musicState.isPlaying ? "default" : "outline";
  }

  function renderMusicEmbed() {
    if (!(isExpanded && hasMusic)) {
      return null;
    }

    if (youtubeEmbedUrl) {
      return (
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-[200px] w-full border-0"
          src={youtubeEmbedUrl}
          title="Focus Music Player"
        />
      );
    }

    if (spotifyEmbedUrl) {
      return (
        <iframe
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="h-[352px] w-full rounded-lg border-0"
          src={spotifyEmbedUrl}
          title="Focus Music Player"
        />
      );
    }

    return (
      <div className="rounded-lg border bg-muted p-4 text-center">
        <p className="mb-2 text-muted-foreground text-sm">
          This music source cannot be embedded.
        </p>
        <Button onClick={handleOpenExternal} size="sm" variant="outline">
          <ExternalLink className="mr-2 h-3 w-3" />
          Open in New Tab
        </Button>
      </div>
    );
  }

  function renderActionButtons() {
    return (
      <div className="flex items-center gap-2">
        {hasMusic && (
          <Button
            className="h-8 min-w-[80px] gap-1.5"
            onClick={handlePlayPauseClick}
            size="sm"
            title={getPlayButtonTitle()}
            variant={getPlayButtonVariant()}
          >
            {isCurrentSession && musicState.isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span className="text-xs">Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span className="text-xs">Play</span>
              </>
            )}
          </Button>
        )}
        {isOwner && podId && (
          <Dialog onOpenChange={setIsDialogOpen} open={isDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-7" size="sm" variant="ghost">
                <Edit className="mr-1 h-3 w-3" />
                Change
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Change Focus Music</DialogTitle>
                <DialogDescription>
                  Update the music URL for this session. Supports YouTube and
                  Spotify links.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="music-url">Music URL</Label>
                  <Input
                    id="music-url"
                    onChange={(e) => setNewMusicUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... or https://open.spotify.com/track/..."
                    value={newMusicUrl}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  disabled={isUpdating}
                  onClick={() => {
                    setIsDialogOpen(false);
                    setNewMusicUrl(musicUrl);
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button disabled={isUpdating} onClick={handleUpdateMusic}>
                  {isUpdating ? "Updating..." : "Update Music"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        {hasMusic && !isEmbeddable && (
          <Button
            className="h-7"
            onClick={handleOpenExternal}
            size="sm"
            variant="ghost"
          >
            <ExternalLink className="mr-1 h-3 w-3" />
            Open
          </Button>
        )}
        {hasMusic && (
          <Button
            className="h-7"
            onClick={() => setIsExpanded(!isExpanded)}
            size="sm"
            variant="ghost"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="mr-1 h-4 w-4" />
                Hide
              </>
            ) : (
              <>
                <ChevronDown className="mr-1 h-4 w-4" />
                Show
              </>
            )}
          </Button>
        )}
      </div>
    );
  }

  async function handleUpdateMusic() {
    if (!podId) {
      toast.error("Pod ID is required");
      return;
    }

    setIsUpdating(true);
    try {
      const result = await updatePodSettings(podId, {
        focusMusicUrl: newMusicUrl || "",
      });

      if (result.success) {
        toast.success("Music updated successfully!");
        setIsDialogOpen(false);
        router.refresh();
        onMusicChanged?.();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error updating music:", error);
      toast.error("Failed to update music. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Card className="w-full">
      <CardContent className="space-y-3 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">Focus Music</span>
            {hasMusic && isCurrentSession && (
              <span
                className={cn(
                  "font-medium text-xs",
                  musicState.isPlaying
                    ? "text-green-600 dark:text-green-400"
                    : "text-muted-foreground"
                )}
              >
                {musicState.isPlaying ? "● Playing" : "○ Paused"}
              </span>
            )}
          </div>
          {renderActionButtons()}
        </div>

        {!hasMusic && (
          <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-center">
            <p className="mb-3 text-muted-foreground text-sm">
              No focus music set for this session
            </p>
            {isOwner && podId && (
              <Button
                onClick={() => setIsDialogOpen(true)}
                size="sm"
                variant="outline"
              >
                <Edit className="mr-2 h-3 w-3" />
                Add Music
              </Button>
            )}
          </div>
        )}

        {isExpanded && hasMusic && (
          <div className="w-full overflow-hidden rounded-lg">
            {renderMusicEmbed()}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
