import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import {
  getCheckins,
  getPodActivity,
  getStreak,
  getStreakHistory,
} from "@/actions/koowerk/checkins";
import { getActivePodFlowInstance } from "@/actions/koowerk/flow-instances";
import {
  ensureStreamChannel,
  getPod,
  updatePodRitualStats,
} from "@/actions/koowerk/pods";
import {
  getNextScheduledSession,
  getPodScheduledSessions,
} from "@/actions/koowerk/scheduled-sessions";
import { getPodSessionHistory } from "@/actions/koowerk/session-history";
import { getActivePodSession } from "@/actions/koowerk/sessions";
import { DeletePodButton } from "@/components/koowerk/delete-pod-button";
import { PodMembersWithPresence } from "@/components/koowerk/pod-members-with-presence";
import { RitualStats } from "@/components/koowerk/ritual-stats";
import { TodaysRitual } from "@/components/koowerk/todays-ritual";
import { env } from "@/lib/env";
import { isPodOwner } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";
import { PodTabs } from "./_components/pod-tabs";

export default async function PodDetailPage({
  params,
}: {
  params: Promise<{ podId: string }>;
}) {
  const { podId } = await params;
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({
        callbackUrl: `/portal/pods/${podId}` as Route,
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

  // Ensure Stream channel exists if Stream is configured
  let streamChannelId = pod.streamChannelId;
  if (env.STREAM_API_KEY && env.STREAM_API_SECRET && !streamChannelId) {
    const channelResult = await ensureStreamChannel(podId);
    if (channelResult.success) {
      streamChannelId = channelResult.streamChannelId;
      // Refresh pod data
      const updatedPod = await getPod(podId);
      if (updatedPod) {
        streamChannelId = updatedPod.streamChannelId;
      }
    }
  }

  // Update pod ritual stats to ensure they're accurate (calculate from actual sessions)
  await updatePodRitualStats(podId);

  // Refresh pod data to get updated stats
  const updatedPod = await getPod(podId);
  const podWithUpdatedStats = updatedPod || pod;

  const [
    _checkins,
    _streak,
    activities,
    streakHistory,
    activeSession,
    activeFlow,
    scheduledSessions,
    nextScheduled,
    sessionHistory,
  ] = await Promise.all([
    getCheckins(podId, { limit: 20 }),
    getStreak(session.user.id),
    getPodActivity(podId, 50),
    getStreakHistory(session.user.id),
    getActivePodSession(podId),
    getActivePodFlowInstance(podId),
    getPodScheduledSessions(podId),
    getNextScheduledSession(podId),
    getPodSessionHistory(podId, "week"),
  ]);

  const isOwner = isPodOwner(
    session.user.id,
    podWithUpdatedStats.members.map((m) => ({
      userId: m.user.id,
      role: m.role,
    }))
  );

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-bold text-3xl text-foreground">
            {podWithUpdatedStats.name}
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Accountability pod • {podWithUpdatedStats.members.length} /{" "}
            {podWithUpdatedStats.maxMembers} members
          </p>
        </div>
        {isOwner && (
          <div className="flex gap-2">
            <DeletePodButton podId={podId} podName={podWithUpdatedStats.name} />
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Column - Main Content */}
        <div className="space-y-8 lg:col-span-2">
          <PodTabs
            activeFlow={activeFlow}
            activeSession={activeSession}
            activities={activities}
            focusMusicUrl={podWithUpdatedStats.focusMusicUrl}
            isOwner={isOwner}
            maxMembers={podWithUpdatedStats.maxMembers}
            nextScheduled={nextScheduled}
            podId={podId}
            podName={podWithUpdatedStats.name}
            scheduledSessions={scheduledSessions}
            sessionHistory={sessionHistory}
            streamApiKey={env.NEXT_PUBLIC_STREAM_API_KEY}
            streamChannelId={streamChannelId}
            todayRitualFocusTrack={podWithUpdatedStats.todayRitualFocusTrack}
            todayRitualIntention={podWithUpdatedStats.todayRitualIntention}
            todayRitualPrompt={podWithUpdatedStats.todayRitualPrompt}
            userId={session.user.id}
            userImage={session.user.image ?? null}
            userName={session.user.name}
          />
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-8">
          <TodaysRitual
            focusTrack={podWithUpdatedStats.todayRitualFocusTrack}
            intention={podWithUpdatedStats.todayRitualIntention}
            prompt={podWithUpdatedStats.todayRitualPrompt}
            updatedAt={podWithUpdatedStats.todayRitualUpdatedAt}
          />
          <RitualStats
            averageAttendance={podWithUpdatedStats.averageAttendance}
            currentStreak={podWithUpdatedStats.currentStreak}
            favoriteRitualPattern={podWithUpdatedStats.favoriteRitualPattern}
            lastRitualDate={podWithUpdatedStats.lastRitualDate}
            longestStreak={podWithUpdatedStats.longestStreak}
            ritualCompletionCount={podWithUpdatedStats.ritualCompletionCount}
            streakHistory={streakHistory}
          />
          <PodMembersWithPresence
            channelId={streamChannelId}
            currentUserId={session.user.id}
            members={podWithUpdatedStats.members}
            streamApiKey={env.NEXT_PUBLIC_STREAM_API_KEY}
          />
        </div>
      </div>
    </div>
  );
}
