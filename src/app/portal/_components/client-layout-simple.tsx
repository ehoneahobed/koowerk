"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Home,
  LogOut,
  Palette,
  Settings,
  User,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { getSession } from "@/actions/get-session";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

type Session = Awaited<ReturnType<typeof getSession>>;

export function PortalClientLayout({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(true);

  const getInitials = (name?: string | null) => {
    if (!name) {
      return "";
    }
    return name
      .split(" ")
      .map((n) => n[0])
      .join("");
  };

  const menuItems = [
    { label: "Dashboard", href: "/portal", icon: Home },
    {
      label: "Settings",
      icon: Settings,
      subItems: [
        { label: "Profile", href: "/portal/settings", icon: User },
        { label: "Billing", href: "/portal/billing", icon: CreditCard },
        { label: "Theme", href: "/portal/settings/theme", icon: Palette },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-10 flex flex-col border-r bg-background transition-all duration-300",
          isCollapsed ? "w-16" : "w-64"
        )}
      >
        {/* Header */}
        <div className="flex h-14 items-center border-b px-4">
          <Link
            className="flex items-center gap-2 font-semibold"
            href="/portal"
          >
            <Home className="h-6 w-6" />
            {!isCollapsed && <span>{siteConfig.name}</span>}
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-auto px-2 py-4">
          <div className="space-y-1">
            {menuItems.map((item) => (
              <div key={item.label}>
                {item.subItems ? (
                  <div className="space-y-1">
                    <button
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 font-medium text-muted-foreground text-sm transition-all hover:bg-accent"
                      onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                      type="button"
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="h-4 w-4" />
                        {!isCollapsed && <span>{item.label}</span>}
                      </div>
                      {!isCollapsed && (
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform",
                            isSettingsExpanded && "rotate-180"
                          )}
                        />
                      )}
                    </button>
                    {!isCollapsed && isSettingsExpanded && (
                      <div className="ml-6 space-y-1">
                        {item.subItems.map((subItem) => (
                          <Link
                            className={cn(
                              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent",
                              pathname === subItem.href && "bg-accent"
                            )}
                            href={subItem.href as Route}
                            key={subItem.href}
                          >
                            <subItem.icon className="h-4 w-4" />
                            <span>{subItem.label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-accent",
                      pathname === item.href && "bg-accent"
                    )}
                    href={(item.href || "#") as Route}
                  >
                    <item.icon className="h-4 w-4" />
                    {!isCollapsed && (
                      <span className="text-sm">{item.label}</span>
                    )}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </nav>

        {/* User Info */}
        {session?.user && (
          <div className="border-t p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage
                  alt={session.user.name || "User"}
                  src={session.user.image || ""}
                />
                <AvatarFallback>
                  {getInitials(session.user.name)}
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex-1 overflow-hidden">
                  <p className="truncate font-medium text-sm">
                    {session.user.name}
                  </p>
                  <p className="truncate text-muted-foreground text-xs">
                    {session.user.email}
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <Button
                className="mt-2 w-full justify-start"
                onClick={async () => {
                  await signOut({
                    fetchOptions: {
                      onSuccess: () => {
                        router.push("/auth/signin");
                      },
                    },
                  });
                }}
                size="sm"
                variant="ghost"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            )}
          </div>
        )}

        {/* Toggle Button */}
        <div className="border-t p-2">
          <Button
            className="w-full"
            onClick={() => setIsCollapsed(!isCollapsed)}
            size="icon"
            variant="ghost"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 transition-all duration-300",
          isCollapsed ? "ml-16" : "ml-64"
        )}
      >
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
