"use client";

import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo,
  Undo,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type RichTextEditorProps = {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  className?: string;
};

export function RichTextEditor({
  content,
  onChange,
  placeholder = "Start writing...",
  className,
}: RichTextEditorProps) {
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-primary underline",
        },
      }),
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor: editorProp }) => {
      onChange(editorProp.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn(
          "prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto min-h-[300px] p-4 focus:outline-none",
          className
        ),
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  const handleImageClick = () => {
    setImageUrl("");
    setImageDialogOpen(true);
  };

  const handleImageSubmit = () => {
    if (imageUrl.trim()) {
      editor.chain().focus().setImage({ src: imageUrl.trim() }).run();
      setImageDialogOpen(false);
      setImageUrl("");
    }
  };

  const handleLinkClick = () => {
    const previousUrl = editor.getAttributes("link").href;
    setLinkUrl(previousUrl || "");
    setLinkDialogOpen(true);
  };

  const handleLinkSubmit = () => {
    if (linkUrl.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: linkUrl.trim() })
        .run();
    }
    setLinkDialogOpen(false);
    setLinkUrl("");
  };

  return (
    <div className="rounded-lg border border-input bg-background">
      <div className="flex flex-wrap items-center gap-1 border-input border-b p-2">
        <Button
          className={cn(editor.isActive("bold") && "bg-muted")}
          disabled={!editor.can().chain().focus().toggleBold().run()}
          onClick={() => editor.chain().focus().toggleBold().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          className={cn(editor.isActive("italic") && "bg-muted")}
          disabled={!editor.can().chain().focus().toggleItalic().run()}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <div className="h-6 w-px bg-border" />
        <Button
          className={cn(editor.isActive("heading", { level: 1 }) && "bg-muted")}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          size="sm"
          type="button"
          variant="ghost"
        >
          H1
        </Button>
        <Button
          className={cn(editor.isActive("heading", { level: 2 }) && "bg-muted")}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          size="sm"
          type="button"
          variant="ghost"
        >
          H2
        </Button>
        <Button
          className={cn(editor.isActive("heading", { level: 3 }) && "bg-muted")}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          size="sm"
          type="button"
          variant="ghost"
        >
          H3
        </Button>
        <div className="h-6 w-px bg-border" />
        <Button
          className={cn(editor.isActive("bulletList") && "bg-muted")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          className={cn(editor.isActive("orderedList") && "bg-muted")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button
          className={cn(editor.isActive("blockquote") && "bg-muted")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Quote className="h-4 w-4" />
        </Button>
        <div className="h-6 w-px bg-border" />
        <Button
          className={cn(editor.isActive("link") && "bg-muted")}
          onClick={handleLinkClick}
          size="sm"
          type="button"
          variant="ghost"
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
        <Button
          onClick={handleImageClick}
          size="sm"
          type="button"
          variant="ghost"
        >
          <ImageIcon className="h-4 w-4" />
        </Button>
        <div className="h-6 w-px bg-border" />
        <Button
          disabled={!editor.can().chain().focus().undo().run()}
          onClick={() => editor.chain().focus().undo().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Undo className="h-4 w-4" />
        </Button>
        <Button
          disabled={!editor.can().chain().focus().redo().run()}
          onClick={() => editor.chain().focus().redo().run()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Redo className="h-4 w-4" />
        </Button>
      </div>
      <EditorContent editor={editor} />
      {!editor.getText() && (
        <div className="pointer-events-none absolute top-16 left-4 text-muted-foreground text-sm">
          {placeholder}
        </div>
      )}
      <Dialog onOpenChange={setImageDialogOpen} open={imageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Image</DialogTitle>
            <DialogDescription>
              Enter the URL of the image you want to insert.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="image-url">Image URL</Label>
              <Input
                id="image-url"
                onChange={(e) => setImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleImageSubmit();
                  }
                }}
                placeholder="https://example.com/image.jpg"
                type="url"
                value={imageUrl}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setImageDialogOpen(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={!imageUrl.trim()}
              onClick={handleImageSubmit}
              type="button"
            >
              Insert Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog onOpenChange={setLinkDialogOpen} open={linkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Link</DialogTitle>
            <DialogDescription>
              Enter the URL for the link. Leave empty to remove the link.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="link-url">Link URL</Label>
              <Input
                id="link-url"
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleLinkSubmit();
                  }
                }}
                placeholder="https://example.com"
                type="url"
                value={linkUrl}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setLinkDialogOpen(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button onClick={handleLinkSubmit} type="button">
              {linkUrl.trim() === "" ? "Remove Link" : "Insert Link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
