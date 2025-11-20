"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MenuItemForm } from "@/components/cms/menu-item-form";
import { MenuItemList } from "@/components/cms/menu-item-list";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type MenuItem = {
  id: string;
  label: string;
  href?: string | null;
  type: string;
  target?: string | null;
  icon?: string | null;
  order: number;
  parentId?: string | null;
  megaMenu: boolean;
  megaMenuColumns?: number | null;
  megaMenuContent?: Record<string, unknown> | null;
  visible: boolean;
  children?: MenuItem[];
};

type MenusClientProps = {
  initialItems: MenuItem[];
};

export function MenusClient({ initialItems }: MenusClientProps) {
  const router = useRouter();
  const [items] = useState<MenuItem[]>(initialItems);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const handleRefresh = () => {
    router.refresh();
    // Update local state after refresh
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setIsDialogOpen(true);
  };

  const handleNew = () => {
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingItem(null);
  };

  const handleSuccess = () => {
    handleDialogClose();
    handleRefresh();
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-end">
        <Button onClick={handleNew}>
          <Plus className="mr-2 h-4 w-4" />
          New Menu Item
        </Button>
      </div>

      <MenuItemList
        items={items}
        onEdit={handleEdit}
        onRefresh={handleRefresh}
      />

      <Dialog onOpenChange={setIsDialogOpen} open={isDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Menu Item" : "New Menu Item"}
            </DialogTitle>
          </DialogHeader>
          <MenuItemForm
            initialData={
              editingItem
                ? {
                    label: editingItem.label,
                    href: editingItem.href,
                    type: editingItem.type,
                    target: editingItem.target || "_self",
                    icon: editingItem.icon,
                    order: editingItem.order,
                    parentId: editingItem.parentId,
                    megaMenu: editingItem.megaMenu,
                    megaMenuColumns: editingItem.megaMenuColumns,
                    megaMenuContent: editingItem.megaMenuContent,
                    visible: editingItem.visible,
                  }
                : undefined
            }
            menuItemId={editingItem?.id}
            onSuccess={handleSuccess}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
