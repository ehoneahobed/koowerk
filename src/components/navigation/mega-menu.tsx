"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MenuItem = {
  id: string;
  label: string;
  href?: string | null;
  type: string;
  target?: string | null;
  visible?: boolean;
  children?: MenuItem[];
};

type MegaMenuProps = {
  item: MenuItem;
  columns: number;
  onClose: () => void;
};

/**
 * Mega Menu Component
 * Displays a multi-column dropdown menu with optional content
 */
export function MegaMenu({ item, columns, onClose }: MegaMenuProps) {
  if (!item.children || item.children.length === 0) {
    return null;
  }

  // Group children into columns
  const itemsPerColumn = Math.ceil(item.children.length / columns);
  const columnGroups: MenuItem[][] = [];

  for (let i = 0; i < columns; i++) {
    const start = i * itemsPerColumn;
    const end = start + itemsPerColumn;
    const column = item.children.slice(start, end);
    if (column.length > 0) {
      columnGroups.push(column);
    }
  }

  return (
    <div
      className="absolute top-full left-0 z-50 mt-1 w-full max-w-4xl rounded-lg border bg-background shadow-lg"
      onMouseLeave={onClose}
      role="menu"
    >
      <div className="relative p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-lg">{item.label}</h3>
          <Button
            className="h-6 w-6 p-0"
            onClick={onClose}
            size="sm"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div
          className={cn(
            "grid gap-6",
            columns === 1 && "grid-cols-1",
            columns === 2 && "grid-cols-2",
            columns === 3 && "grid-cols-3",
            columns === 4 && "grid-cols-4",
            columns === 5 && "grid-cols-5",
            columns === 6 && "grid-cols-6"
          )}
        >
          {columnGroups.map((column) => {
            const columnKey = column.map((c) => c.id).join("-");
            return (
              <div className="space-y-2" key={columnKey}>
                {column.map((child) => (
                  <MegaMenuItem item={child} key={child.id} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MegaMenuItem({ item }: { item: MenuItem }) {
  if (item.visible === false) {
    return null;
  }

  if (item.children && item.children.length > 0) {
    return (
      <div className="space-y-1">
        <div className="mb-2 font-semibold text-foreground text-sm">
          {item.label}
        </div>
        <div className="space-y-1 pl-2">
          {item.children.map((child) => (
            <MegaMenuItem item={child} key={child.id} />
          ))}
        </div>
      </div>
    );
  }

  if (!item.href) {
    return (
      <div className="font-medium text-foreground/70 text-sm">{item.label}</div>
    );
  }

  return (
    <Link
      className="block py-1 text-foreground/70 text-sm transition-colors hover:text-foreground"
      href={item.href as Parameters<typeof Link>[0]["href"]}
      target={item.target || "_self"}
    >
      {item.label}
    </Link>
  );
}
