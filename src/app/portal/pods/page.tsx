import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getUserPods } from "@/actions/koowerk/pods";
import { CreatePodForm } from "@/components/koowerk/create-pod-form";
import { PodCard } from "@/components/koowerk/pod-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { redirectAfterLogin } from "@/lib/utils";

export default async function PodsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/pods" }));
  }

  const pods = await getUserPods(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl text-foreground">My Pods</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Join accountability pods to stay consistent and focused
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Pod
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Pod</DialogTitle>
              <DialogDescription>
                Create a new accountability pod. You'll be the owner and can
                invite others to join.
              </DialogDescription>
            </DialogHeader>
            <CreatePodForm />
          </DialogContent>
        </Dialog>
      </div>

      {pods.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="mb-4 text-center text-muted-foreground text-sm">
              You're not in any pods yet. Create one or join an existing pod to
              get started!
            </p>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Pod
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Pod</DialogTitle>
                  <DialogDescription>
                    Create a new accountability pod. You'll be the owner and can
                    invite others to join.
                  </DialogDescription>
                </DialogHeader>
                <CreatePodForm />
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pods.map((pod) => (
            <PodCard
              createdAt={pod.createdAt}
              id={pod.id}
              key={pod.id}
              maxMembers={pod.maxMembers}
              memberCount={pod.memberCount}
              name={pod.name}
            />
          ))}
        </div>
      )}
    </div>
  );
}
