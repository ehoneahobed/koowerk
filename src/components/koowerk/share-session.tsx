"use client";

import { Check, Link2, Share2, Twitter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  generateSessionCompleteShareContent,
  generateSessionStartShareContent,
  getSessionShareUrl,
  type ShareTemplate,
  shareFocusSession,
} from "@/actions/koowerk/sessions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ShareSessionProps = {
  sessionId: string;
  podName: string;
  duration: number;
  completed?: boolean;
  outcome?: string;
  className?: string;
};

/**
 * Share session component with X/Twitter and copy link options
 */
export function ShareSession({
  sessionId,
  podName,
  duration,
  completed = false,
  outcome,
  className,
}: ShareSessionProps) {
  const [isSharing, setIsSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateShareContent = async (): Promise<ShareTemplate> => {
    if (completed) {
      return await generateSessionCompleteShareContent(
        podName,
        duration,
        outcome
      );
    }
    return await generateSessionStartShareContent(podName, duration);
  };

  const handleShare = async (platform: "twitter" | "linkedin" | "copy") => {
    setIsSharing(true);
    try {
      const shareContent = await generateShareContent();
      const baseUrl =
        typeof window !== "undefined" ? window.location.origin : "";
      const shareUrl = await getSessionShareUrl(sessionId, baseUrl);

      if (platform === "copy") {
        // Copy to clipboard
        const text = `${shareContent.text}\n\n${shareUrl}`;
        await navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Link copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
      } else if (platform === "twitter") {
        // Share to X/Twitter
        const text = encodeURIComponent(shareContent.text);
        const url = encodeURIComponent(shareUrl);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
        window.open(twitterUrl, "_blank", "width=550,height=420");

        // Record the share
        await shareFocusSession(sessionId, "twitter");
        toast.success("Shared to X!");
      } else if (platform === "linkedin") {
        // Share to LinkedIn
        const url = encodeURIComponent(shareUrl);
        const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        window.open(linkedInUrl, "_blank", "width=550,height=420");

        // Record the share
        await shareFocusSession(sessionId, "linkedin");
        toast.success("Shared to LinkedIn!");
      }
    } catch (error) {
      console.error("Error sharing:", error);
      toast.error("Failed to share. Please try again.");
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={className}
          disabled={isSharing}
          size="sm"
          variant="outline"
        >
          <Share2 className="mr-2 h-4 w-4" />
          Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          disabled={isSharing}
          onClick={() => handleShare("twitter")}
        >
          <Twitter className="mr-2 h-4 w-4" />
          Share on X
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={isSharing}
          onClick={() => handleShare("linkedin")}
        >
          <Share2 className="mr-2 h-4 w-4" />
          Share on LinkedIn
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={isSharing}
          onClick={() => handleShare("copy")}
        >
          {copied ? (
            <>
              <Check className="mr-2 h-4 w-4" />
              Copied!
            </>
          ) : (
            <>
              <Link2 className="mr-2 h-4 w-4" />
              Copy Link
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
