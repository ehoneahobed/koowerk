import { notFound } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { isAdmin } from "@/lib/rbac";
import { MediaPageClient } from "./_components/media-page-client";

export default async function MediaPage() {
  const session = await getSession();

  if (!(session?.user && isAdmin(session.user))) {
    notFound();
  }

  return <MediaPageClient />;
}
