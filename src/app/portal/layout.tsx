import { PortalClientLayout } from "./_components/client-layout";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalClientLayout>{children}</PortalClientLayout>;
}
