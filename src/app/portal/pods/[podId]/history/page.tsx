import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getPod } from "@/actions/koowerk/pods";
import { getPodSessionHistory } from "@/actions/koowerk/session-history";
import { SessionHistoryView } from "@/components/koowerk/session-history-view";
import { redirectAfterLogin } from "@/lib/utils";

export default async function PodHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ podId: string }>;
  searchParams: Promise<{ period?: "day" | "week" | "month" }>;
}) {
  const { podId } = await params;
  const { period = "week" } = await searchParams;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/pods/${podId}/history` as Route,
      })
    );
  }

  const pod = await getPod(podId);

  if (!pod) {
    notFound();
  }

  const isMember = pod.members.some((m) => m.user.id === session.user.id);
  if (!isMember) {
    redirect("/portal/pods");
  }

  const history = await getPodSessionHistory(podId, period);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Session History</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          {pod.name} • Historical session data and analytics
        </p>
      </div>

      <SessionHistoryView defaultPeriod={period} history={history} />
    </div>
  );
}
