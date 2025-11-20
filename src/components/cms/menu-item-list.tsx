"use client";

import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deleteMenuItem, toggleMenuItemVisibility } from "@/actions/cms/menus";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type MenuItem = {
  id: string;
  label: string;
  href?: string | null;
  type: string;
  order: number;
  visible: boolean;
  megaMenu: boolean;
  children?: MenuItem[];
};

type MenuItemListProps = {
  items: MenuItem[];
  onEdit: (item: MenuItem) => void;
  onRefresh: () => void;
};

function MenuItemRow({
  item,
  level = 0,
  onEdit,
  onRefresh,
}: {
  item: MenuItem;
  level?: number;
  onEdit: (item: MenuItem) => void;
  onRefresh: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const hasChildren = item.children && item.children.length > 0;
  const indent = level * 24;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteMenuItem(item.id);
      if (result.success) {
        toast.success("Menu item deleted successfully");
        onRefresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to delete menu item");
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleToggleVisibility = async () => {
    setIsToggling(true);
    try {
      const result = await toggleMenuItemVisibility(item.id);
      if (result.success) {
        toast.success(
          result.data.visible
            ? "Menu item is now visible"
            : "Menu item is now hidden"
        );
        onRefresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to toggle visibility");
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <>
      <div
        className="flex items-center gap-2 border-b py-3 hover:bg-muted/50"
        style={{ paddingLeft: `${indent}px` }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {hasChildren ? (
            <button
              className="flex-shrink-0 rounded p-1 hover:bg-muted"
              onClick={() => setIsExpanded(!isExpanded)}
              type="button"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <div className="w-6" />
          )}

          <GripVertical className="h-4 w-4 flex-shrink-0 text-muted-foreground" />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium">{item.label}</span>
              {item.megaMenu && (
                <span className="rounded bg-primary/10 px-2 py-0.5 text-primary text-xs">
                  Mega Menu
                </span>
              )}
              {!item.visible && (
                <span className="text-muted-foreground text-xs">(Hidden)</span>
              )}
            </div>
            <div className="truncate text-muted-foreground text-sm">
              {item.href || "No URL"}
              {item.type !== "link" && ` (${item.type})`}
            </div>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <Button
            disabled={isToggling}
            onClick={handleToggleVisibility}
            size="sm"
            title={item.visible ? "Hide" : "Show"}
            variant="ghost"
          >
            {item.visible ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>

          <Button
            onClick={() => onEdit(item)}
            size="sm"
            title="Edit"
            variant="ghost"
          >
            <Pencil className="h-4 w-4" />
          </Button>

          <Button
            onClick={() => setShowDeleteDialog(true)}
            size="sm"
            title="Delete"
            variant="ghost"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div>
          {item.children?.map((child) => (
            <MenuItemRow
              item={child}
              key={child.id}
              level={level + 1}
              onEdit={onEdit}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      )}

      <AlertDialog onOpenChange={setShowDeleteDialog} open={showDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Menu Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{item.label}&quot;? This
              will also delete all child menu items. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function MenuItemList({ items, onEdit, onRefresh }: MenuItemListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border p-8 text-center text-muted-foreground">
        <p>No menu items found. Create your first menu item to get started.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <div className="border-b bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2 font-medium text-sm">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1">Label</div>
          <div className="w-32">Actions</div>
        </div>
      </div>
      <div>
        {items.map((item) => (
          <MenuItemRow
            item={item}
            key={item.id}
            onEdit={onEdit}
            onRefresh={onRefresh}
          />
        ))}
      </div>
    </div>
  );
}
