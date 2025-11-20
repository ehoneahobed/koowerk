"use client";

import { useEffect, useState } from "react";
import { extractHeadings, type Heading } from "@/lib/blog-utils";
import { cn } from "@/lib/utils";

type TableOfContentsProps = {
  content: string;
  className?: string;
};

export function TableOfContents({ content, className }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const extracted = extractHeadings(content);
    setHeadings(extracted);

    // Add IDs to headings in the DOM
    const headingElements = document.querySelectorAll("h1, h2, h3, h4, h5, h6");
    for (const heading of headingElements) {
      const text = heading.textContent?.trim() || "";
      if (text && !heading.id) {
        const id = text
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");
        heading.id = id;
      }
    }
  }, [content]);

  useEffect(() => {
    if (headings.length === 0) {
      return;
    }

    function handleScroll() {
      const scrollPosition = window.scrollY + 100;
      let current = "";

      for (const heading of headings) {
        const element = document.getElementById(heading.id);
        if (element && element.offsetTop <= scrollPosition) {
          current = heading.id;
        }
      }

      setActiveId(current);
    }

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, [headings]);

  if (headings.length === 0) {
    return null;
  }

  function scrollToHeading(id: string) {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  }

  return (
    <nav className={cn("space-y-2", className)}>
      <h3 className="font-semibold text-sm uppercase tracking-wide">
        Table of Contents
      </h3>
      <ul className="space-y-1">
        {headings.map((heading) => (
          <li key={heading.id}>
            <button
              className={cn(
                "block w-full text-left text-sm transition-colors hover:text-primary",
                heading.level === 1 && "pl-0 font-medium",
                heading.level === 2 && "pl-4",
                heading.level === 3 && "pl-8",
                heading.level === 4 && "pl-12",
                heading.level === 5 && "pl-16",
                heading.level === 6 && "pl-20",
                activeId === heading.id
                  ? "font-medium text-primary"
                  : "text-muted-foreground"
              )}
              onClick={() => scrollToHeading(heading.id)}
              type="button"
            >
              {heading.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
