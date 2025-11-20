import { getMenuItems } from "@/actions/cms/menus";
import { MainNav } from "./main-nav";

/**
 * Server component wrapper that fetches menu items and passes them to the client navigation component
 */
export async function NavWrapper() {
  const items = await getMenuItems();

  return (
    <MainNav
      items={
        items.map((item) => ({
          ...item,
          megaMenuContent:
            item.megaMenuContent &&
            typeof item.megaMenuContent === "object" &&
            !Array.isArray(item.megaMenuContent)
              ? (item.megaMenuContent as Record<string, unknown>)
              : null,
        })) as Parameters<typeof MainNav>[0]["items"]
      }
    />
  );
}
