"use client";

import { FlowLibrary } from "@/components/koowerk/flow-library";
import { FocusSessionView } from "@/components/koowerk/focus-session-view";
import { JitsiRoom } from "@/components/koowerk/jitsi-room";
import { PodActivityFeed } from "@/components/koowerk/pod-activity-feed";
import { PodChat } from "@/components/koowerk/pod-chat";
import { PodSessionHistory } from "@/components/koowerk/pod-session-history";
import { PodSettings } from "@/components/koowerk/pod-settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type PodTabsProps = {
  podId: string;
  isOwner: boolean;
  activeSession: Awaited<
    ReturnType<typeof import("@/actions/koowerk/sessions").getActivePodSession>
  >;
  activeFlow: Awaited<
    ReturnType<
      typeof import("@/actions/koowerk/flow-instances").getActivePodFlowInstance
    >
  >;
  scheduledSessions: Awaited<
    ReturnType<
      typeof import("@/actions/koowerk/scheduled-sessions").getPodScheduledSessions
    >
  >;
  nextScheduled: Awaited<
    ReturnType<
      typeof import("@/actions/koowerk/scheduled-sessions").getNextScheduledSession
    >
  >;
  focusMusicUrl: string | null;
  streamChannelId: string | null;
  streamApiKey: string | undefined;
  userId: string;
  userName: string | null;
  userImage: string | null;
  activities: Awaited<
    ReturnType<typeof import("@/actions/koowerk/checkins").getPodActivity>
  >;
  sessionHistory: Awaited<
    ReturnType<
      typeof import("@/actions/koowerk/session-history").getPodSessionHistory
    >
  >;
  podName: string;
  maxMembers: number;
  todayRitualFocusTrack: string | null;
  todayRitualPrompt: string | null;
  todayRitualIntention: string | null;
};

export function PodTabs({
  podId,
  isOwner,
  activeSession,
  activeFlow,
  scheduledSessions,
  nextScheduled,
  focusMusicUrl,
  streamChannelId,
  streamApiKey,
  userId,
  userName,
  userImage,
  activities,
  sessionHistory,
  podName,
  maxMembers,
  todayRitualFocusTrack,
  todayRitualPrompt,
  todayRitualIntention,
}: PodTabsProps) {
  return (
    <Tabs defaultValue="focus">
      <TabsList className="grid w-full grid-cols-5 lg:grid-cols-6">
        <TabsTrigger value="focus">Focus Session</TabsTrigger>
        <TabsTrigger value="chat">Chat</TabsTrigger>
        <TabsTrigger value="checkins">Check-ins</TabsTrigger>
        <TabsTrigger value="video">Video Room</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
        {isOwner && <TabsTrigger value="settings">Settings</TabsTrigger>}
      </TabsList>

      <TabsContent className="space-y-6" value="focus">
        <FocusSessionView
          activeFlow={activeFlow}
          activeSession={activeSession}
          focusMusicUrl={focusMusicUrl}
          isOwner={isOwner}
          nextScheduled={nextScheduled}
          podId={podId}
          scheduledSessions={scheduledSessions}
        />
      </TabsContent>

      <TabsContent className="space-y-6" value="chat">
        {streamChannelId && streamApiKey ? (
          <PodChat
            channelId={streamChannelId}
            podId={podId}
            streamApiKey={streamApiKey}
            userId={userId}
            userImage={userImage || undefined}
            userName={userName || undefined}
          />
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground text-sm">
                {streamApiKey
                  ? "Chat channel is being set up. Please refresh the page."
                  : "Chat is not available. Stream Chat is not configured. Please set NEXT_PUBLIC_STREAM_API_KEY in your environment variables."}
              </p>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent className="space-y-6" value="checkins">
        <Card>
          <CardHeader>
            <CardTitle>Pod Activity</CardTitle>
            <p className="mt-2 text-muted-foreground text-sm">
              {activeFlow
                ? "Check-ins from your active flow session and past sessions appear here."
                : "Check-ins are part of focus sessions and flows. Join or start a session to check in."}
            </p>
          </CardHeader>
          <CardContent>
            <PodActivityFeed activities={activities} />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="video">
        <JitsiRoom podId={podId} />
      </TabsContent>

      <TabsContent className="space-y-6" value="history">
        <PodSessionHistory history={sessionHistory} podId={podId} />
      </TabsContent>

      {isOwner && (
        <TabsContent className="space-y-6" value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Pod Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <PodSettings
                initialFocusMusicUrl={focusMusicUrl}
                initialMaxMembers={maxMembers}
                initialName={podName}
                initialTodayRitualFocusTrack={todayRitualFocusTrack}
                initialTodayRitualIntention={todayRitualIntention}
                initialTodayRitualPrompt={todayRitualPrompt}
                podId={podId}
              />
            </CardContent>
          </Card>
          <FlowLibrary isOwner={isOwner} podId={podId} />
        </TabsContent>
      )}
    </Tabs>
  );
}
