"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updatePodSettings } from "@/actions/koowerk/pods";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  type UpdatePodFormValues,
  updatePodSchema,
} from "@/lib/validations/koowerk.schema";

type PodSettingsProps = {
  podId: string;
  initialName: string;
  initialMaxMembers: number;
  initialFocusMusicUrl?: string | null;
  initialTodayRitualFocusTrack?: string | null;
  initialTodayRitualPrompt?: string | null;
  initialTodayRitualIntention?: string | null;
};

export function PodSettings({
  podId,
  initialName,
  initialMaxMembers,
  initialFocusMusicUrl,
  initialTodayRitualFocusTrack,
  initialTodayRitualPrompt,
  initialTodayRitualIntention,
}: PodSettingsProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<UpdatePodFormValues>({
    resolver: zodResolver(updatePodSchema),
    defaultValues: {
      name: initialName,
      maxMembers: initialMaxMembers,
      focusMusicUrl: initialFocusMusicUrl || "",
      todayRitualFocusTrack: initialTodayRitualFocusTrack || "",
      todayRitualPrompt: initialTodayRitualPrompt || "",
      todayRitualIntention: initialTodayRitualIntention || "",
    },
  });

  async function onSubmit(data: UpdatePodFormValues) {
    setIsSubmitting(true);
    try {
      const result = await updatePodSettings(podId, data);
      if (result.success) {
        toast.success("Pod settings updated!");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to update pod settings. Please try again.");
      console.error("Error updating pod:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pod Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Indie Hackers Pod" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="maxMembers"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Members</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  max={20}
                  min={2}
                  onChange={(e) =>
                    field.onChange(Number.parseInt(e.target.value, 10))
                  }
                  type="number"
                />
              </FormControl>
              <p className="text-muted-foreground text-sm">
                Recommended: 3-6 members for best accountability
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="focusMusicUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Focus Music URL</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="https://youtube.com/watch?v=... or https://open.spotify.com/..."
                  type="url"
                />
              </FormControl>
              <p className="text-muted-foreground text-sm">
                Optional: Add a YouTube or Spotify link for focus sessions
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4 border-t pt-6">
          <div>
            <h3 className="mb-2 font-semibold text-lg">Today's Ritual</h3>
            <p className="mb-4 text-muted-foreground text-sm">
              Set daily inspiration for your pod. These can be updated each day.
            </p>
          </div>

          <FormField
            control={form.control}
            name="todayRitualFocusTrack"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Today's Focus Track</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="e.g., Complete the landing page design"
                    value={field.value || ""}
                  />
                </FormControl>
                <p className="text-muted-foreground text-sm">
                  Optional: What should the pod focus on today?
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="todayRitualPrompt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Today's Prompt</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="e.g., What's one thing you want to accomplish today that will move you closer to your goal?"
                    rows={3}
                    value={field.value || ""}
                  />
                </FormControl>
                <p className="text-muted-foreground text-sm">
                  Optional: A question or prompt for reflection
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="todayRitualIntention"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Today's Intention</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="e.g., I will stay focused and avoid distractions during my focus sessions"
                    rows={3}
                    value={field.value || ""}
                  />
                </FormControl>
                <p className="text-muted-foreground text-sm">
                  Optional: Set the intention for today's work
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
      </form>
    </Form>
  );
}
