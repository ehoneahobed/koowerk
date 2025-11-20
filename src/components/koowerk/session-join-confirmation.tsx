"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SessionJoinConfirmationProps = {
  isOpen: boolean;
  currentPodName: string;
  newPodName: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Confirmation dialog shown when user tries to join a new session
 * while already in an active session
 */
export function SessionJoinConfirmation({
  isOpen,
  currentPodName,
  newPodName,
  onConfirm,
  onCancel,
}: SessionJoinConfirmationProps) {
  return (
    <Dialog onOpenChange={onCancel} open={isOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Switch Focus Session?</DialogTitle>
          <DialogDescription>
            You're currently in a focus session with{" "}
            <span className="font-medium">{currentPodName}</span>. Joining{" "}
            <span className="font-medium">{newPodName}</span> will leave your
            current session.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
          <Button onClick={onConfirm}>Leave & Join New Session</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
