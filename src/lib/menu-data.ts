import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Clock,
  Compass,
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
  Trophy,
  User,
  Users,
} from "lucide-react";

export type MenuItem = {
  label: string;
  href?: string;
  icon: LucideIcon;
  category?: "general" | "cms" | "koowerk" | "other";
  subMenu?: MenuItem[];
  adminOnly?: boolean; // If true, only show for admins
};

export const menuItems: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/portal",
    icon: Home,
    category: "general",
  },
  {
    label: "Pods",
    href: "/portal/pods",
    icon: Users,
    category: "koowerk",
  },
  {
    label: "Sessions",
    href: "/portal/sessions",
    icon: Clock,
    category: "koowerk",
  },
  {
    label: "Discover",
    href: "/portal/discover",
    icon: Compass,
    category: "koowerk",
  },
  {
    label: "Analytics",
    href: "/portal/analytics",
    icon: BarChart3,
    category: "koowerk",
  },
  {
    label: "Leaderboard",
    href: "/portal/leaderboard",
    icon: Trophy,
    category: "koowerk",
  },
  {
    label: "CMS",
    icon: LayoutDashboard,
    category: "cms",
    adminOnly: true,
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
        adminOnly: true,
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

/**
 * Filters menu items based on user role
 * Removes items with adminOnly: true if user is not admin
 * Also recursively filters submenus
 */
export function filterMenuItemsByRole(
  items: MenuItem[],
  user: { role?: string } | Record<string, unknown> | null | undefined
): MenuItem[] {
  const isAdmin = (user as { role?: string })?.role === "admin";

  return items
    .filter((item) => {
      // Filter out admin-only items if user is not admin
      if (item.adminOnly && !isAdmin) {
        return false;
      }
      return true;
    })
    .map((item) => {
      // Recursively filter submenus
      if (item.subMenu) {
        return {
          ...item,
          subMenu: filterMenuItemsByRole(item.subMenu, user),
        };
      }
      return item;
    });
}
