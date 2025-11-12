import {
  FileText,
  Folder,
  Home,
  Image,
  LayoutDashboard,
  List,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
} from "lucide-react";

export const menuItems = [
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
    label: "Settings",
    href: "/portal/settings",
    icon: Settings,
  },
];
