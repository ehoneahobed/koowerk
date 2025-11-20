import { getSession } from "@/actions/get-session";
import { PortalClientLayout } from "./_components/client-layout";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  return <PortalClientLayout session={session}>{children}</PortalClientLayout>;
}
