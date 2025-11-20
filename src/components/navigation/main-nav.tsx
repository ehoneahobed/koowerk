"use client";

import { ChevronDown, Menu as MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MegaMenu } from "./mega-menu";

type MenuItem = {
  id: string;
  label: string;
  href?: string | null;
  type: string;
  target?: string | null;
  icon?: string | null;
  visible?: boolean;
  megaMenu: boolean | null | undefined;
  megaMenuColumns?: number | null;
  megaMenuContent?: Record<string, unknown> | null;
  children?: MenuItem[];
};

type MainNavProps = {
  items: MenuItem[];
};

/**
 * Render a mega menu item with hover functionality
 */
function MegaMenuItem({
  item,
  isActive,
}: {
  item: MenuItem;
  isActive: boolean;
  pathname?: string;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="menuitem"
      tabIndex={0}
    >
      <button
        className={cn(
          "flex items-center gap-1 px-3 py-2 font-medium text-sm transition-colors",
          isActive ? "text-primary" : "text-foreground/70 hover:text-foreground"
        )}
        type="button"
      >
        {item.label}
        <ChevronDown className="h-4 w-4" />
      </button>
      {isHovered && (
        <MegaMenu
          columns={item.megaMenuColumns || 3}
          item={item}
          onClose={() => setIsHovered(false)}
        />
      )}
    </div>
  );
}

/**
 * Render a dropdown menu item with children
 */
function DropdownMenuItem({
  item,
  isActive,
  pathname,
}: {
  item: MenuItem;
  isActive: boolean;
  pathname: string;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="group relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="menuitem"
      tabIndex={0}
    >
      <button
        className={cn(
          "flex items-center gap-1 px-3 py-2 font-medium text-sm transition-colors",
          isActive ? "text-primary" : "text-foreground/70 hover:text-foreground"
        )}
        type="button"
      >
        {item.label}
        <ChevronDown className="h-4 w-4" />
      </button>
      {isHovered && (
        <div className="absolute top-full left-0 z-50 mt-1 w-48 rounded-md border bg-background shadow-lg">
          <div className="py-1">
            {item.children?.map((child) => (
              <NavItem item={child} key={child.id} pathname={pathname} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NavItem({ item, pathname }: { item: MenuItem; pathname: string }) {
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.href && pathname === item.href;

  if (item.visible === false || item.visible === null) {
    return null;
  }

  if (item.megaMenu === true && hasChildren) {
    return <MegaMenuItem isActive={Boolean(isActive)} item={item} />;
  }

  if (hasChildren) {
    return (
      <DropdownMenuItem
        isActive={Boolean(isActive)}
        item={item}
        pathname={pathname}
      />
    );
  }

  if (!item.href) {
    return null;
  }

  return (
    <Link
      className={cn(
        "px-3 py-2 font-medium text-sm transition-colors",
        isActive ? "text-primary" : "text-foreground/70 hover:text-foreground"
      )}
      href={item.href as Parameters<typeof Link>[0]["href"]}
      target={item.target || "_self"}
    >
      {item.label}
    </Link>
  );
}

export function MainNav({ items }: MainNavProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden items-center gap-1 md:flex">
        {items.map((item) => (
          <NavItem item={item} key={item.id} pathname={pathname} />
        ))}
      </nav>

      {/* Mobile Navigation */}
      <div className="md:hidden">
        <Button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          size="sm"
          variant="ghost"
        >
          <MenuIcon className="h-5 w-5" />
        </Button>
        {isMobileMenuOpen && (
          <div className="absolute top-full right-0 left-0 mt-2 border-t bg-background shadow-lg">
            <div className="flex flex-col space-y-2 p-4">
              {items.map((item) => (
                <MobileNavItem
                  item={item}
                  key={item.id}
                  onClose={() => setIsMobileMenuOpen(false)}
                  pathname={pathname}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function MobileNavItem({
  item,
  pathname,
  onClose,
}: {
  item: MenuItem;
  pathname: string;
  onClose: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.href && pathname === item.href;

  if (item.visible === false || item.visible === null) {
    return null;
  }

  if (hasChildren) {
    return (
      <div>
        <button
          className={cn(
            "flex w-full items-center justify-between px-3 py-2 font-medium text-sm",
            isActive ? "text-primary" : "text-foreground"
          )}
          onClick={() => setIsExpanded(!isExpanded)}
          type="button"
        >
          {item.label}
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              isExpanded && "rotate-180"
            )}
          />
        </button>
        {isExpanded && (
          <div className="space-y-1 pl-4">
            {item.children?.map((child) => (
              <MobileNavItem
                item={child}
                key={child.id}
                onClose={onClose}
                pathname={pathname}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!item.href) {
    return null;
  }

  return (
    <Link
      className={cn(
        "block px-3 py-2 font-medium text-sm",
        isActive ? "text-primary" : "text-foreground"
      )}
      href={item.href as Parameters<typeof Link>[0]["href"]}
      onClick={onClose}
      target={item.target || "_self"}
    >
      {item.label}
    </Link>
  );
}
