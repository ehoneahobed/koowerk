"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type MusicState = {
  musicUrl: string | null;
  isPlaying: boolean;
  sessionId: string | null; // Track which session is playing
  sessionType: "focus-session" | "flow-instance" | null;
};

type MusicContextType = {
  musicState: MusicState;
  setMusic: (
    url: string | null,
    sessionId: string | null,
    sessionType: "focus-session" | "flow-instance" | null
  ) => void;
  togglePlayPause: () => void;
  stopMusic: () => void;
};

const MusicContext = createContext<MusicContextType | undefined>(undefined);

/**
 * Provider for persistent focus music that continues playing across navigation
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const [musicState, setMusicState] = useState<MusicState>({
    musicUrl: null,
    isPlaying: false,
    sessionId: null,
    sessionType: null,
  });
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  /**
   * Sets the music URL and starts playing
   */
  const setMusic = (
    url: string | null,
    sessionId: string | null,
    sessionType: "focus-session" | "flow-instance" | null
  ) => {
    setMusicState({
      musicUrl: url,
      isPlaying: url !== null,
      sessionId,
      sessionType,
    });
  };

  /**
   * Toggles play/pause state
   */
  const togglePlayPause = () => {
    setMusicState((prev) => ({
      ...prev,
      isPlaying: !prev.isPlaying,
    }));
  };

  /**
   * Stops the music completely
   */
  const stopMusic = () => {
    setMusicState({
      musicUrl: null,
      isPlaying: false,
      sessionId: null,
      sessionType: null,
    });
  };

  /**
   * Control iframe playback based on isPlaying state
   */
  useEffect(() => {
    if (!(iframeRef.current && musicState.musicUrl)) {
      return;
    }

    // For YouTube embeds, we can't directly control playback via postMessage
    // The iframe will continue playing as long as it's mounted
    // For Spotify, same limitation - it manages its own playback
    // The key is keeping the iframe mounted even when navigating away
  }, [musicState.musicUrl]);

  return (
    <MusicContext.Provider
      value={{ musicState, setMusic, togglePlayPause, stopMusic }}
    >
      {children}
      {/* Persistent hidden iframe that keeps music playing */}
      {musicState.musicUrl && musicState.isPlaying && (
        <div
          aria-hidden="true"
          className="-z-50 pointer-events-none fixed inset-0 opacity-0"
        >
          {getYouTubeEmbedUrl(musicState.musicUrl) && (
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen // Force remount when URL changes
              className="h-0 w-0 border-0"
              key={musicState.musicUrl}
              ref={iframeRef}
              src={
                getYouTubeEmbedUrl(musicState.musicUrl) +
                "&autoplay=1&loop=1&mute=0"
              }
              title="Persistent Focus Music"
            />
          )}
          {getSpotifyEmbedUrl(musicState.musicUrl) &&
            !getYouTubeEmbedUrl(musicState.musicUrl) && (
              <iframe
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="h-0 w-0 border-0" // Force remount when URL changes
                key={musicState.musicUrl}
                ref={iframeRef}
                src={`${getSpotifyEmbedUrl(musicState.musicUrl)}&autoplay=true`}
                title="Persistent Focus Music"
              />
            )}
        </div>
      )}
    </MusicContext.Provider>
  );
}

/**
 * Hook to access music context
 */
export function useMusic() {
  const context = useContext(MusicContext);
  if (context === undefined) {
    throw new Error("useMusic must be used within a MusicProvider");
  }
  return context;
}

// Regex patterns for URL parsing (moved to top level for performance)
const YOUTUBE_PATTERNS = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]+)/,
] as const;

const SPOTIFY_PATTERNS = [
  /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/,
  /spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/,
] as const;

/**
 * Converts YouTube URLs to embed format
 */
function getYouTubeEmbedUrl(url: string): string | null {
  for (const pattern of YOUTUBE_PATTERNS) {
    const match = url.match(pattern);
    if (match?.[1]) {
      return `https://www.youtube.com/embed/${match[1]}?rel=0`;
    }
  }

  return null;
}

/**
 * Converts Spotify URLs to embed format
 */
function getSpotifyEmbedUrl(url: string): string | null {
  for (const pattern of SPOTIFY_PATTERNS) {
    const match = url.match(pattern);
    if (match?.[1] && match[2]) {
      return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
    }
  }

  return null;
}
