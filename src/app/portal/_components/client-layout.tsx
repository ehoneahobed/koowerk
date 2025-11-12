"use client";

import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Package2,
  PanelLeft,
  Settings,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSession } from "@/hooks/use-session";
import { signOut } from "@/lib/auth-client";
import { menuItems } from "@/lib/menu-data";
import { cn } from "@/lib/utils";

export function PortalClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useSession();
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const router = useRouter();

  const getInitials = (name?: string | null) => {
    if (!name) {
      return "";
    }
    return name
      .split(" ")
      .map((n) => n[0])
      .join("");
  };

  const getPageTitle = () => {
    const item = menuItems.find((menuItem) => {
      if (menuItem.href === pathname) {
        return menuItem;
      }
      if (menuItem.subMenu) {
        return menuItem.subMenu.find((subItem) => subItem.href === pathname);
      }
      return null;
    }) ?? { label: "Dashboard" };

    return item?.label;
  };

  return (
    <TooltipProvider>
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-10 hidden flex-col border-r bg-background transition-all duration-300 sm:flex",
            isCollapsed ? "w-14" : "w-64"
          )}
        >
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link
              className="flex items-center gap-2 font-semibold"
              href="/portal"
            >
              <Package2 className="h-6 w-6" />
              <span className={cn(isCollapsed && "hidden")}>
                Auth Boilerplate
              </span>
            </Link>
          </div>
          <nav className="flex-1 overflow-auto py-2">
            <ul className="grid items-start px-2 font-medium text-sm lg:px-4">
              {menuItems.map((item) => (
                <li key={item.label}>
                  {item.subMenu ? (
                    <Collapsible>
                      <CollapsibleTrigger asChild>
                        <div className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary">
                          <div className="flex items-center gap-3">
                            <item.icon className="h-4 w-4" />
                            {!isCollapsed && <span>{item.label}</span>}
                          </div>
                          {!isCollapsed && <ChevronDown className="h-4 w-4" />}
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="ml-7">
                        {item.subMenu.map((subItem) =>
                          subItem.subMenu ? (
                            <Collapsible key={subItem.label}>
                              <CollapsibleTrigger asChild>
                                <div className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary">
                                  <div className="flex items-center gap-3">
                                    <subItem.icon className="h-4 w-4" />
                                    {!isCollapsed && (
                                      <span>{subItem.label}</span>
                                    )}
                                  </div>
                                  {!isCollapsed && (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </div>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="ml-7">
                                {subItem.subMenu.map((nestedItem) => (
                                  <Link
                                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                                    href={{ pathname: nestedItem.href }}
                                    key={nestedItem.label}
                                  >
                                    <nestedItem.icon className="h-4 w-4" />
                                    {nestedItem.label}
                                  </Link>
                                ))}
                              </CollapsibleContent>
                            </Collapsible>
                          ) : (
                            <Link
                              className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                              href={{ pathname: subItem.href }}
                              key={subItem.label}
                            >
                              <subItem.icon className="h-4 w-4" />
                              {subItem.label}
                            </Link>
                          )
                        )}
                      </CollapsibleContent>
                    </Collapsible>
                  ) : (
                    <Fragment key={item.label}>
                      {isCollapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Link
                              className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                              href={{ pathname: item.href || "#" }}
                            >
                              <item.icon className="h-4 w-4" />
                              <span className="sr-only">{item.label}</span>
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Link
                          className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                          href={{ pathname: item.href || "#" }}
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      )}
                    </Fragment>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <nav className="mt-auto border-t p-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  className="w-full justify-start gap-2 p-2"
                  variant="ghost"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      alt={user?.name || "User"}
                      src={user?.image || ""}
                    />
                    <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
                  </Avatar>
                  <div
                    className={cn(
                      "flex flex-col items-start",
                      isCollapsed && "hidden"
                    )}
                  >
                    <p className="font-medium text-sm leading-none">
                      {user?.name}
                    </p>
                    <p className="text-muted-foreground text-xs leading-none">
                      {user?.email}
                    </p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="font-medium text-sm leading-none">
                      {user?.name}
                    </p>
                    <p className="text-muted-foreground text-xs leading-none">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <UserIcon className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <div className="p-2">
                  <ThemeToggle />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await signOut({
                      fetchOptions: {
                        onSuccess: () => {
                          router.push(`/auth/signin?callbackUrl=${pathname}`);
                        },
                      },
                    });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </aside>
        <div
          className={cn(
            "flex flex-col transition-all duration-300 sm:gap-4 sm:py-4",
            isCollapsed ? "sm:pl-14" : "sm:pl-64"
          )}
        >
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button className="sm:hidden" size="icon" variant="outline">
                  <PanelLeft className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent className="sm:max-w-xs" side="left">
                <nav className="grid gap-6 font-medium text-lg">
                  <Link
                    className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-lg text-primary-foreground md:text-base"
                    href="#"
                  >
                    <Package2 className="h-5 w-5 transition-all group-hover:scale-110" />
                    <span className="sr-only">Auth Boilerplate</span>
                  </Link>
                  {menuItems.map((item) => (
                    <Fragment key={item.label}>
                      {item.subMenu ? (
                        <Collapsible className="grid gap-4">
                          <CollapsibleTrigger className="flex items-center justify-between">
                            <span className="font-semibold text-lg">
                              {item.label}
                            </span>
                            <ChevronDown className="h-5 w-5" />
                          </CollapsibleTrigger>
                          <CollapsibleContent className="ml-4 grid gap-4">
                            {item.subMenu.map((subItem) =>
                              subItem.subMenu ? (
                                <Collapsible
                                  className="grid gap-4"
                                  key={subItem.label}
                                >
                                  <CollapsibleTrigger className="flex items-center justify-between">
                                    <span className="font-semibold text-lg">
                                      {subItem.label}
                                    </span>
                                    <ChevronDown className="h-5 w-5" />
                                  </CollapsibleTrigger>
                                  <CollapsibleContent className="ml-4 grid gap-4">
                                    {subItem.subMenu.map((nestedItem) => (
                                      <Link
                                        className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                                        href={{ pathname: nestedItem.href }}
                                        key={nestedItem.label}
                                      >
                                        <nestedItem.icon className="h-5 w-5" />
                                        {nestedItem.label}
                                      </Link>
                                    ))}
                                  </CollapsibleContent>
                                </Collapsible>
                              ) : (
                                <Link
                                  className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                                  href={{ pathname: subItem.href }}
                                  key={subItem.label}
                                >
                                  <subItem.icon className="h-5 w-5" />
                                  {subItem.label}
                                </Link>
                              )
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                      ) : (
                        <Link
                          className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
                          href={{ pathname: item.href || "#" }}
                        >
                          <item.icon className="h-5 w-5" />
                          {item.label}
                        </Link>
                      )}
                    </Fragment>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
            <Button
              className="hidden sm:inline-flex"
              onClick={() => setIsCollapsed(!isCollapsed)}
              size="icon"
              variant="outline"
            >
              {isCollapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
              <span className="sr-only">Toggle Sidebar</span>
            </Button>
            <h1 className="font-semibold text-lg">{getPageTitle()}</h1>
            <div className="relative ml-auto flex-1 md:grow-0" />
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="relative" size="icon" variant="outline">
                  <Bell className="h-5 w-5" />
                  <span className="sr-only">Notifications</span>
                  <span className="-top-1 -right-1 absolute h-3 w-3 rounded-full border-2 border-background bg-red-500" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <div className="flex flex-col">
                    <p className="font-semibold">New user registered</p>
                    <p className="text-muted-foreground text-xs">
                      A new user has signed up.
                    </p>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <div className="flex flex-col">
                    <p className="font-semibold">Password changed</p>
                    <p className="text-muted-foreground text-xs">
                      Your password was recently changed.
                    </p>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-center text-primary">
                  View all notifications
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
