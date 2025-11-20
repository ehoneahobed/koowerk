import { getCurrentUser } from "@/actions/get-current-user";
import { getSession } from "@/actions/get-session";
import { isAdmin } from "@/lib/rbac";
import { PortalClientLayout } from "./_components/client-layout";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const user = await getCurrentUser();
  const userIsAdmin = user ? isAdmin(user) : false;
  return (
    <PortalClientLayout isAdmin={userIsAdmin} session={session}>
      {children}
    </PortalClientLayout>
  );
}
