import { notFound, redirect } from "next/navigation";
import { getAllMenuItems } from "@/actions/cms/menus";
import { getSession } from "@/actions/get-session";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";
import { MenusClient } from "./_components/menus-client";

export default async function MenusPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/cms/menus" }));
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const menuItems = await getAllMenuItems();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl text-foreground">Menu Items</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Manage your navigation menu items. Create dropdown menus and mega
            menus to organize your site navigation.
          </p>
        </div>
      </div>

      <MenusClient
        initialItems={
          menuItems.map((item) => ({
            ...item,
            megaMenuContent:
              item.megaMenuContent &&
              typeof item.megaMenuContent === "object" &&
              !Array.isArray(item.megaMenuContent)
                ? (item.megaMenuContent as Record<string, unknown>)
                : null,
          })) as Parameters<typeof MenusClient>[0]["initialItems"]
        }
      />
    </div>
  );
}
