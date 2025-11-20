"use client";

import { Check, Copy, Facebook, Linkedin, Twitter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SocialShareProps = {
  url: string;
  title: string;
  description?: string;
  className?: string;
};

export function SocialShare({
  url,
  title,
  description: _description,
  className,
}: SocialShareProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="font-medium text-muted-foreground text-sm">Share:</span>
      <div className="flex gap-1">
        <Button asChild className="h-9 w-9 p-0" size="sm" variant="outline">
          <a
            aria-label="Share on Twitter"
            href={shareLinks.twitter}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Twitter className="h-4 w-4" />
          </a>
        </Button>
        <Button asChild className="h-9 w-9 p-0" size="sm" variant="outline">
          <a
            aria-label="Share on Facebook"
            href={shareLinks.facebook}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Facebook className="h-4 w-4" />
          </a>
        </Button>
        <Button asChild className="h-9 w-9 p-0" size="sm" variant="outline">
          <a
            aria-label="Share on LinkedIn"
            href={shareLinks.linkedin}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Linkedin className="h-4 w-4" />
          </a>
        </Button>
        <Button
          aria-label="Copy link"
          className="h-9 w-9 p-0"
          onClick={handleCopy}
          size="sm"
          variant="outline"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
