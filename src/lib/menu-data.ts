import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  FileText,
  Folder,
  HelpCircle,
  Home,
  Image,
  LayoutDashboard,
  List,
  Menu,
  Palette,
  Plug,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  User,
} from "lucide-react";

export type MenuItem = {
  label: string;
  href?: string;
  icon: LucideIcon;
  category?: "general" | "cms" | "other";
  subMenu?: MenuItem[];
};

export const menuItems: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/portal",
    icon: Home,
    category: "general",
  },
  {
    label: "CMS",
    icon: LayoutDashboard,
    category: "cms",
    subMenu: [
      {
        label: "CMS Dashboard",
        href: "/portal/cms",
        icon: LayoutDashboard,
      },
      {
        label: "Posts",
        icon: FileText,
        subMenu: [
          {
            label: "All Posts",
            href: "/portal/cms/posts",
            icon: List,
          },
          {
            label: "New Post",
            href: "/portal/cms/posts/new",
            icon: Plus,
          },
        ],
      },
      {
        label: "Pages",
        icon: FileText,
        subMenu: [
          {
            label: "All Pages",
            href: "/portal/cms/pages",
            icon: List,
          },
          {
            label: "New Page",
            href: "/portal/cms/pages/new",
            icon: Plus,
          },
        ],
      },
      {
        label: "Media Library",
        href: "/portal/cms/media",
        icon: Image,
      },
      {
        label: "Categories",
        href: "/portal/cms/categories",
        icon: Folder,
      },
      {
        label: "Tags",
        href: "/portal/cms/tags",
        icon: Tag,
      },
      {
        label: "Menu Items",
        href: "/portal/cms/menus",
        icon: Menu,
      },
    ],
  },
  {
    label: "Help & Support",
    href: "/portal/help",
    icon: HelpCircle,
    category: "other",
  },
  {
    label: "Settings",
    icon: Settings,
    category: "other",
    subMenu: [
      {
        label: "Billing Settings",
        href: "/portal/billing",
        icon: CreditCard,
      },
      {
        label: "Profile Settings",
        href: "/portal/settings/profile",
        icon: User,
      },
      {
        label: "Theme Settings",
        href: "/portal/settings/theme",
        icon: Palette,
      },
      {
        label: "Integrations",
        href: "/portal/settings/integrations",
        icon: Plug,
      },
    ],
  },
];

// Keep existing menu items for backward compatibility
export const legacyMenuItems = [
  {
    label: "Dashboard",
    href: "/portal",
    icon: Home,
  },
  {
    label: "Products",
    icon: ShoppingCart,
    subMenu: [
      {
        label: "All Products",
        href: "/portal/products",
        icon: List,
      },
      {
        label: "Add Product",
        href: "/portal/products/add",
        icon: Plus,
      },
    ],
  },
  {
    label: "CMS",
    icon: FileText,
    subMenu: [
      {
        label: "Dashboard",
        href: "/portal/cms",
        icon: LayoutDashboard,
      },
      {
        label: "Posts",
        icon: FileText,
        subMenu: [
          {
            label: "All Posts",
            href: "/portal/cms/posts",
            icon: List,
          },
          {
            label: "New Post",
            href: "/portal/cms/posts/new",
            icon: Plus,
          },
        ],
      },
      {
        label: "Pages",
        icon: FileText,
        subMenu: [
          {
            label: "All Pages",
            href: "/portal/cms/pages",
            icon: List,
          },
          {
            label: "New Page",
            href: "/portal/cms/pages/new",
            icon: Plus,
          },
        ],
      },
      {
        label: "Media Library",
        href: "/portal/cms/media",
        icon: Image,
      },
      {
        label: "Categories",
        href: "/portal/cms/categories",
        icon: Folder,
      },
      {
        label: "Tags",
        href: "/portal/cms/tags",
        icon: Tag,
      },
    ],
  },
  {
    label: "Billing",
    href: "/portal/billing",
    icon: CreditCard,
  },
  {
    label: "Settings",
    icon: Settings,
    subMenu: [
      {
        label: "Profile",
        href: "/portal/settings",
        icon: User,
      },
      {
        label: "Theme",
        href: "/portal/settings/theme",
        icon: Palette,
      },
    ],
  },
];
