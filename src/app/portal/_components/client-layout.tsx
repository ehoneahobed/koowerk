"use client";

import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Package2,
  Search,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { getSession } from "@/actions/get-session";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signOut } from "@/lib/auth-client";
import {
  filterMenuItemsByRole,
  type MenuItem,
  menuItems,
} from "@/lib/menu-data";
import { cn } from "@/lib/utils";

type Session = Awaited<ReturnType<typeof getSession>>;

/**
 * Renders a simple menu link item
 */
function MenuLinkItem({
  item,
  isActive,
  isSidebarCollapsed,
  iconSize = "h-5 w-5",
}: {
  item: MenuItem;
  isActive: boolean;
  isSidebarCollapsed: boolean;
  iconSize?: string;
}) {
  return (
    <Link
      className={cn(
        "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
        isActive
          ? "font-medium text-sidebar-foreground"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
      data-active={isActive}
      href={(item.href || "#") as Route}
      style={undefined}
    >
      {isActive && (
        <div
          className="absolute top-0 bottom-0 left-0 w-1 rounded-r"
          style={{ backgroundColor: "var(--theme-secondary)" }}
        />
      )}
      <item.icon className={cn(iconSize, "flex-shrink-0")} />
      {!isSidebarCollapsed && <span>{item.label}</span>}
    </Link>
  );
}

/**
 * Renders a nested menu item (third level)
 */
function NestedMenuItem({
  item,
  pathname,
  isSidebarCollapsed,
}: {
  item: MenuItem;
  pathname: string;
  isSidebarCollapsed: boolean;
}) {
  const isActive = pathname === item.href;
  return (
    <li>
      <Link
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          isActive
            ? "font-medium text-sidebar-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
        data-active={isActive}
        href={(item.href || "#") as Route}
        style={undefined}
      >
        <item.icon className="h-3 w-3 flex-shrink-0" />
        {!isSidebarCollapsed && <span>{item.label}</span>}
      </Link>
    </li>
  );
}

/**
 * Renders a submenu item (second level)
 */
function SubMenuItem({
  item,
  pathname,
  expandedMenus,
  isSidebarCollapsed,
  isAnyChildActive,
  toggleMenu,
}: {
  item: MenuItem;
  pathname: string;
  expandedMenus: Record<string, boolean>;
  isSidebarCollapsed: boolean;
  isAnyChildActive: (item: MenuItem) => boolean;
  toggleMenu: (label: string) => void;
}) {
  const isSubActive = pathname === item.href;
  const hasNestedSubMenu = item.subMenu && item.subMenu.length > 0;
  const isNestedExpanded = expandedMenus[item.label] ?? false;
  const isNestedSubMenuActive = hasNestedSubMenu && isAnyChildActive(item);

  if (hasNestedSubMenu) {
    return (
      <li>
        <button
          className={cn(
            "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
            isNestedSubMenuActive
              ? "font-medium text-sidebar-foreground"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}
          data-active={isNestedSubMenuActive}
          onClick={() => toggleMenu(item.label)}
          style={undefined}
          type="button"
        >
          {isNestedSubMenuActive && (
            <div
              className="absolute top-0 bottom-0 left-0 w-1 rounded-r"
              style={{ backgroundColor: "var(--theme-secondary)" }}
            />
          )}
          <item.icon className="h-4 w-4 flex-shrink-0" />
          {!isSidebarCollapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              {isNestedExpanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </>
          )}
        </button>
        {isNestedExpanded && !isSidebarCollapsed && (
          <ul className="mt-1 ml-4 space-y-1 border-gray-100 border-l-2 pl-4 dark:border-gray-700">
            {item.subMenu?.map((nestedItem) => (
              <NestedMenuItem
                isSidebarCollapsed={isSidebarCollapsed}
                item={nestedItem}
                key={nestedItem.label}
                pathname={pathname}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  return (
    <li>
      <Link
        className={cn(
          "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          isSubActive
            ? "font-medium text-sidebar-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
        data-active={isSubActive}
        href={(item.href || "#") as Route}
        style={undefined}
      >
        {isSubActive && (
          <div
            className="absolute top-0 bottom-0 left-0 w-1 rounded-r"
            style={{ backgroundColor: "var(--theme-secondary)" }}
          />
        )}
        <item.icon className="h-4 w-4 flex-shrink-0" />
        {!isSidebarCollapsed && <span>{item.label}</span>}
      </Link>
    </li>
  );
}

/**
 * Renders a menu item with optional submenu
 */
function MenuItemWithSubmenu({
  item,
  pathname,
  expandedMenus,
  isSidebarCollapsed,
  isAnyChildActive,
  toggleMenu,
}: {
  item: MenuItem;
  pathname: string;
  expandedMenus: Record<string, boolean>;
  isSidebarCollapsed: boolean;
  isAnyChildActive: (item: MenuItem) => boolean;
  toggleMenu: (label: string) => void;
}) {
  const isActive = pathname === item.href;
  const hasSubMenu = item.subMenu && item.subMenu.length > 0;
  const isExpanded = expandedMenus[item.label] ?? false;
  const isSubMenuActive = hasSubMenu && isAnyChildActive(item);

  if (!hasSubMenu) {
    return (
      <li>
        <MenuLinkItem
          isActive={isActive}
          isSidebarCollapsed={isSidebarCollapsed}
          item={item}
        />
      </li>
    );
  }

  return (
    <li>
      <button
        className={cn(
          "relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
          isSubMenuActive
            ? "font-medium text-sidebar-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
        data-active={isSubMenuActive}
        onClick={() => toggleMenu(item.label)}
        style={undefined}
        type="button"
      >
        {isSubMenuActive && (
          <div
            className="absolute top-0 bottom-0 left-0 w-1 rounded-r"
            style={{ backgroundColor: "var(--theme-secondary)" }}
          />
        )}
        <item.icon className="h-5 w-5 flex-shrink-0" />
        {!isSidebarCollapsed && (
          <>
            <span className="flex-1 text-left">{item.label}</span>
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </>
        )}
      </button>
      {isExpanded && !isSidebarCollapsed && (
        <ul className="mt-1 ml-4 space-y-1 border-gray-100 border-l-2 pl-4 dark:border-gray-700">
          {item.subMenu?.map((subItem) => (
            <SubMenuItem
              expandedMenus={expandedMenus}
              isAnyChildActive={isAnyChildActive}
              isSidebarCollapsed={isSidebarCollapsed}
              item={subItem}
              key={subItem.label}
              pathname={pathname}
              toggleMenu={toggleMenu}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function PortalClientLayout({
  children,
  session,
  isAdmin: userIsAdmin = false,
}: {
  children: React.ReactNode;
  session: Session;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(
    {}
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Helper function to check if any child (including nested) is active
  const isAnyChildActive = useCallback(
    (item: MenuItem): boolean => {
      if (!item.subMenu) {
        return false;
      }
      return item.subMenu.some((subItem) => {
        if (subItem.href === pathname) {
          return true;
        }
        if (subItem.subMenu) {
          return isAnyChildActive(subItem);
        }
        return false;
      });
    },
    [pathname]
  );

  const toggleMenu = (label: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const getInitials = (name?: string | null) => {
    if (!name) {
      return "";
    }
    return name
      .split(" ")
      .map((n) => n[0])
      .join("");
  };

  // Filter menu items by user role and group by category (memoized to prevent unnecessary re-renders)
  const filteredMenuItems = useMemo(
    () => filterMenuItemsByRole(menuItems, session?.user),
    [session?.user]
  );

  const generalItems = useMemo(
    () => filteredMenuItems.filter((item) => item.category === "general"),
    [filteredMenuItems]
  );
  const koowerkItems = useMemo(
    () => filteredMenuItems.filter((item) => item.category === "koowerk"),
    [filteredMenuItems]
  );
  const cmsItems = useMemo(
    () => filteredMenuItems.filter((item) => item.category === "cms"),
    [filteredMenuItems]
  );
  const otherItems = useMemo(
    () => filteredMenuItems.filter((item) => item.category === "other"),
    [filteredMenuItems]
  );

  // Helper to check if a single item should be expanded
  const shouldExpandItem = useCallback(
    (item: MenuItem): boolean => {
      if (!item.subMenu) {
        return false;
      }
      return isAnyChildActive(item);
    },
    [isAnyChildActive]
  );

  // Helper to check nested sub-items
  const checkNestedItems = useCallback(
    (subItems: MenuItem[]): Record<string, boolean> => {
      const expanded: Record<string, boolean> = {};
      for (const subItem of subItems) {
        if (subItem.subMenu && isAnyChildActive(subItem)) {
          expanded[subItem.label] = true;
        }
      }
      return expanded;
    },
    [isAnyChildActive]
  );

  // Auto-expand parent menus when child items are active
  useEffect(() => {
    const checkAndExpand = (items: MenuItem[]) => {
      const expanded: Record<string, boolean> = {};
      for (const item of items) {
        if (item.subMenu) {
          if (shouldExpandItem(item)) {
            expanded[item.label] = true;
          }
          // Check nested items too
          const nestedExpanded = checkNestedItems(item.subMenu);
          Object.assign(expanded, nestedExpanded);
        }
      }
      return expanded;
    };

    const initialExpanded = {
      ...checkAndExpand(generalItems),
      ...checkAndExpand(koowerkItems),
      ...checkAndExpand(cmsItems),
      ...checkAndExpand(otherItems),
    };

    // Only update state if there are actual changes to avoid infinite loops
    setExpandedMenus((prev) => {
      // Check if any of the initial expanded values differ from current state
      const hasChanges = Object.keys(initialExpanded).some(
        (key) => initialExpanded[key] !== prev[key]
      );

      // If no changes, return previous state to prevent re-render
      if (!hasChanges) {
        return prev;
      }

      // Merge with existing state to preserve manually toggled menus
      return { ...prev, ...initialExpanded };
    });
  }, [
    generalItems,
    koowerkItems,
    cmsItems,
    otherItems,
    shouldExpandItem,
    checkNestedItems,
  ]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-10 flex flex-col border-sidebar-border border-r bg-sidebar transition-all duration-300",
          isSidebarCollapsed ? "w-16" : "w-64"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 flex-shrink-0 items-center gap-2 border-sidebar-border border-b px-6">
          <div className="flex items-center gap-2">
            <Package2
              className="h-6 w-6 flex-shrink-0"
              style={{ color: "var(--theme-primary)" }}
            />
            {!isSidebarCollapsed && (
              <span
                className="font-bold text-lg"
                style={{ color: "var(--theme-primary)" }}
              >
                KooWerk
              </span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
          {/* General Section */}
          <div>
            {!isSidebarCollapsed && (
              <h3 className="mb-2 px-3 font-semibold text-sidebar-foreground/60 text-xs uppercase tracking-wider">
                General
              </h3>
            )}
            <ul className="space-y-1">
              {generalItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <li key={item.label}>
                    <Link
                      className={cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                        isActive
                          ? "font-medium text-sidebar-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                      data-active={isActive}
                      href={(item.href || "#") as Route}
                      style={undefined}
                    >
                      {isActive && (
                        <div
                          className="absolute top-0 bottom-0 left-0 w-1 rounded-r"
                          style={{ backgroundColor: "var(--theme-secondary)" }}
                        />
                      )}
                      <item.icon className="h-5 w-5 flex-shrink-0" />
                      {!isSidebarCollapsed && <span>{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Koowerk Section */}
          {koowerkItems.length > 0 && (
            <div>
              {!isSidebarCollapsed && (
                <h3 className="mb-2 px-3 font-semibold text-sidebar-foreground/60 text-xs uppercase tracking-wider">
                  Koowerk
                </h3>
              )}
              <ul className="space-y-1">
                {koowerkItems.map((item) => (
                  <MenuItemWithSubmenu
                    expandedMenus={expandedMenus}
                    isAnyChildActive={isAnyChildActive}
                    isSidebarCollapsed={isSidebarCollapsed}
                    item={item}
                    key={item.label}
                    pathname={pathname}
                    toggleMenu={toggleMenu}
                  />
                ))}
              </ul>
            </div>
          )}

          {/* CMS Section */}
          {cmsItems.length > 0 && (
            <div>
              {!isSidebarCollapsed && (
                <h3 className="mb-2 px-3 font-semibold text-sidebar-foreground/60 text-xs uppercase tracking-wider">
                  CMS
                </h3>
              )}
              <ul className="space-y-1">
                {cmsItems.map((item) => (
                  <MenuItemWithSubmenu
                    expandedMenus={expandedMenus}
                    isAnyChildActive={isAnyChildActive}
                    isSidebarCollapsed={isSidebarCollapsed}
                    item={item}
                    key={item.label}
                    pathname={pathname}
                    toggleMenu={toggleMenu}
                  />
                ))}
              </ul>
            </div>
          )}

          {/* Other Section */}
          <div>
            {!isSidebarCollapsed && (
              <h3 className="mb-2 px-3 font-semibold text-sidebar-foreground/60 text-xs uppercase tracking-wider">
                Other
              </h3>
            )}
            <ul className="space-y-1">
              {otherItems.map((item) => (
                <MenuItemWithSubmenu
                  expandedMenus={expandedMenus}
                  isAnyChildActive={isAnyChildActive}
                  isSidebarCollapsed={isSidebarCollapsed}
                  item={item}
                  key={item.label}
                  pathname={pathname}
                  toggleMenu={toggleMenu}
                />
              ))}
            </ul>
          </div>
        </nav>

        {/* Log Out */}
        <div className="flex-shrink-0 border-sidebar-border border-t bg-sidebar p-4">
          <button
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sidebar-foreground/70 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isSidebarCollapsed && "justify-center"
            )}
            onClick={async () => {
              await signOut({
                fetchOptions: {
                  onSuccess: () => {
                    router.push(`/auth/signin?callbackUrl=${pathname}`);
                  },
                },
              });
            }}
            type="button"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {!isSidebarCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={cn(
          "flex flex-1 flex-col transition-all duration-300",
          isSidebarCollapsed ? "pl-16" : "pl-64"
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-border border-b bg-background px-6">
          {/* Sidebar Toggle */}
          <Button
            className="h-9 w-9"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            size="icon"
            variant="ghost"
          >
            <Menu className="h-5 w-5" />
          </Button>
          {/* Search Bar */}
          <div className="relative max-w-md flex-1">
            <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              className="w-full rounded-lg border-border bg-input pr-4 pl-10 text-foreground focus:bg-background"
              placeholder="Search..."
              type="search"
            />
          </div>

          {/* Right Side */}
          <div className="ml-auto flex items-center gap-4">
            {/* Theme Toggle - Admin Only */}
            {userIsAdmin && <ThemeToggle />}

            {/* Notification Bell */}
            <Button className="relative" size="icon" variant="ghost">
              <Bell className="h-5 w-5 text-foreground" />
              <span className="-right-1 -top-1 absolute flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                3
              </span>
            </Button>

            {/* User Avatar */}
            <Avatar className="h-9 w-9">
              <AvatarImage
                alt={session?.user?.name || "User"}
                src={session?.user?.image || ""}
              />
              <AvatarFallback
                className="text-sm text-white"
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                {getInitials(session?.user?.name)}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
