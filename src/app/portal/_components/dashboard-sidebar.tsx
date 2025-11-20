"use client";

import { CreditCard, LayoutDashboard, LogOut, Settings } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";

const sidebarItems = [
  {
    title: "Dashboard",
    href: "/portal",
    icon: LayoutDashboard,
  },
  {
    title: "Billing",
    href: "/portal/billing",
    icon: CreditCard,
  },
  {
    title: "Settings",
    href: "/portal/settings",
    icon: Settings,
  },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/40">
      <div className="flex h-14 items-center border-b px-6 font-bold text-lg">
        Xpresaas
      </div>
      <div className="flex-1 overflow-auto py-4">
        <nav className="grid items-start px-4 font-medium text-sm">
          {sidebarItems.map((item) => (
            <Link
              className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary ${
                pathname === item.href
                  ? "bg-muted text-primary"
                  : "text-muted-foreground"
              }`}
              href={item.href as Route}
              key={item.href}
            >
              <item.icon className="h-4 w-4" />
              {item.title}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t p-4">
        <Button
          className="w-full justify-start gap-2"
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          variant="outline"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
