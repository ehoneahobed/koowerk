"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getCategories } from "@/actions/cms/categories";
import {
  createMenuItem,
  getMenuItemsFlat,
  updateMenuItem,
} from "@/actions/cms/menus";
import { getPages } from "@/actions/cms/pages";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { MenuItemFormData } from "@/lib/validations/cms.schema";
import { menuItemSchema } from "@/lib/validations/cms.schema";

/**
 * Render form fields based on menu type
 */
function MenuTypeFields({
  menuType,
  form,
  pages,
  categories,
}: {
  menuType: string | undefined;
  // biome-ignore lint/suspicious/noExplicitAny: Form type is complex and inferred correctly at usage
  form: any;
  pages: Array<{ id: string; title: string; slug: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
}) {
  if (menuType === "page") {
    return (
      <FormField
        control={form.control}
        name="href"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Page</FormLabel>
            <FormControl>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                {...field}
                onChange={(e) => {
                  const selectedPage = pages.find(
                    (p) => p.id === e.target.value
                  );
                  field.onChange(selectedPage?.slug || "");
                }}
                value={pages.find((p) => p.slug === field.value)?.id || ""}
              >
                <option value="">Select a page</option>
                {pages.map((page) => (
                  <option key={page.id} value={page.id}>
                    {page.title}
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  if (menuType === "category") {
    return (
      <FormField
        control={form.control}
        name="href"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Category</FormLabel>
            <FormControl>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                {...field}
                onChange={(e) => {
                  const selectedCategory = categories.find(
                    (c) => c.id === e.target.value
                  );
                  field.onChange(selectedCategory?.slug || "");
                }}
                value={categories.find((c) => c.slug === field.value)?.id || ""}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  if (menuType === "blog") {
    return (
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
        <p className="text-blue-900 text-sm dark:text-blue-100">
          This menu item will automatically link to{" "}
          <code className="rounded bg-blue-100 px-1 dark:bg-blue-900">
            /blog
          </code>{" "}
          (the blog archive page).
        </p>
      </div>
    );
  }

  if (menuType === "link" || menuType === "custom") {
    return (
      <FormField
        control={form.control}
        name="href"
        render={({ field }) => (
          <FormItem>
            <FormLabel>URL</FormLabel>
            <FormControl>
              <Input
                placeholder={
                  menuType === "link"
                    ? "/about or https://example.com"
                    : "Custom URL"
                }
                {...field}
                value={field.value || ""}
              />
            </FormControl>
            <FormDescription>
              Enter a relative path (e.g., /about) or full URL (e.g.,
              https://example.com)
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  return null;
}

type MenuItemFormProps = {
  menuItemId?: string;
  initialData?: {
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
  };
  onSuccess?: () => void;
};

export function MenuItemForm({
  menuItemId,
  initialData,
  onSuccess,
}: MenuItemFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pages, setPages] = useState<
    Array<{ id: string; title: string; slug: string }>
  >([]);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string; slug: string }>
  >([]);
  const [parentItems, setParentItems] = useState<
    Array<{ id: string; label: string }>
  >([]);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Load pages, categories, and parent menu items
  useEffect(() => {
    const loadData = async () => {
      const [pagesResult, categoriesResult, menuItemsResult] =
        await Promise.all([
          getPages({ limit: 100 }),
          getCategories(),
          getMenuItemsFlat(),
        ]);

      setPages(
        pagesResult.pages.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
        }))
      );
      setCategories(
        categoriesResult.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))
      );
      const filtered = menuItemId
        ? menuItemsResult.filter((item) => item.id !== menuItemId)
        : menuItemsResult;
      setParentItems(
        filtered.map((item) => ({ id: item.id, label: item.label }))
      );
    };

    loadData();
  }, [menuItemId]);

  const form = useForm({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      label: initialData?.label || "",
      href: initialData?.href || "",
      type:
        (initialData?.type as
          | "link"
          | "page"
          | "category"
          | "blog"
          | "custom") || "link",
      target: (initialData?.target as "_self" | "_blank") || "_self",
      icon: initialData?.icon || "",
      order: initialData?.order ?? 0,
      parentId: initialData?.parentId || null,
      megaMenu: initialData?.megaMenu ?? false,
      megaMenuColumns: initialData?.megaMenuColumns || null,
      megaMenuContent: initialData?.megaMenuContent || null,
      visible: initialData?.visible ?? true,
    },
  });

  const menuType = form.watch("type");
  const megaMenuEnabled = form.watch("megaMenu");

  /**
   * Generate href based on menu item type
   */
  const generateHref = (type: string, href: string | null | undefined) => {
    if (type === "page" && href) {
      return href.startsWith("/") ? href.slice(1) : href;
    }
    if (type === "category" && href) {
      return href.includes("/") ? href.split("/").pop() || href : href;
    }
    if (type === "blog") {
      return "blog";
    }
    return href;
  };

  /**
   * Handle successful form submission
   */
  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["menuItems"] });
    toast.success(
      menuItemId
        ? "Menu item updated successfully"
        : "Menu item created successfully"
    );
    if (onSuccess) {
      onSuccess();
    } else {
      router.push("/portal/cms/menus");
      router.refresh();
    }
  };

  const onSubmit = async (data: MenuItemFormData) => {
    setIsSubmitting(true);
    try {
      const href = generateHref(data.type, data.href);
      const result = menuItemId
        ? await updateMenuItem({ ...data, href, id: menuItemId })
        : await createMenuItem({ ...data, href });

      if (result.success) {
        handleSuccess();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label</FormLabel>
              <FormControl>
                <Input placeholder="Menu item label" {...field} />
              </FormControl>
              <FormDescription>
                The text that will be displayed in the navigation menu
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...field}
                >
                  <option value="link">Custom Link</option>
                  <option value="blog">Blog</option>
                  <option value="page">Page</option>
                  <option value="category">Category</option>
                  <option value="custom">Custom</option>
                </select>
              </FormControl>
              <FormDescription>
                Select the type of menu item. Blog, pages, and categories will
                auto-generate URLs.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <MenuTypeFields
          categories={categories}
          form={form}
          menuType={menuType}
          pages={pages}
        />

        <FormField
          control={form.control}
          name="target"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Link Target</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...field}
                >
                  <option value="_self">Same Window</option>
                  <option value="_blank">New Window</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="icon"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Icon (Optional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="Icon name or identifier"
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormDescription>
                Optional icon identifier (e.g., "home", "user", etc.)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent Menu Item (Optional)</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  {...field}
                  onChange={(e) => field.onChange(e.target.value || null)}
                  value={field.value || ""}
                >
                  <option value="">None (Top Level)</option>
                  {parentItems.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.label}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormDescription>
                Select a parent menu item to create a nested menu structure
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="order"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Order</FormLabel>
              <FormControl>
                <Input
                  placeholder="0"
                  type="number"
                  {...field}
                  onChange={(e) =>
                    field.onChange(Number.parseInt(e.target.value, 10) || 0)
                  }
                  value={field.value}
                />
              </FormControl>
              <FormDescription>
                Lower numbers appear first in the menu
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="megaMenu"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Enable Mega Menu</FormLabel>
                <FormDescription>
                  Enable multi-column mega menu layout for this item and its
                  children
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        {megaMenuEnabled && (
          <FormField
            control={form.control}
            name="megaMenuColumns"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mega Menu Columns</FormLabel>
                <FormControl>
                  <Input
                    max="6"
                    min="1"
                    placeholder="3"
                    type="number"
                    {...field}
                    onChange={(e) =>
                      field.onChange(
                        Number.parseInt(e.target.value, 10) || null
                      )
                    }
                    value={field.value || ""}
                  />
                </FormControl>
                <FormDescription>
                  Number of columns in the mega menu (1-6)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="visible"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Visible</FormLabel>
                <FormDescription>
                  Show this item in the navigation menu
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <div className="flex gap-4">
          <Button disabled={isSubmitting} type="submit">
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (menuItemId) {
                return "Update Menu Item";
              }
              return "Create Menu Item";
            })()}
          </Button>
          <Button
            onClick={() => {
              if (onSuccess) {
                onSuccess();
              } else {
                router.back();
              }
            }}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
