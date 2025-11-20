"use client";

import { Bell, BellOff, Settings, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useFlowAlarm } from "@/hooks/use-flow-alarm";

export function AlarmSettings() {
  const {
    preferences,
    hasNotificationPermission,
    audioAvailable,
    requestPermission,
    toggleAlarm,
    toggleSound,
    toggleNotifications,
    setVolume,
  } = useFlowAlarm();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Settings className="mr-2 h-4 w-4" />
          Alarm Settings
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alarm Settings</DialogTitle>
          <DialogDescription>
            Configure audio and notification alerts for phase transitions
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {/* Master Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="alarm-enabled">Enable Alarms</Label>
              <p className="text-muted-foreground text-xs">
                Turn alarms on or off completely
              </p>
            </div>
            <Switch
              checked={preferences.enabled}
              id="alarm-enabled"
              onCheckedChange={toggleAlarm}
            />
          </div>

          {/* Sound Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="sound-enabled">Sound Alarms</Label>
                <p className="text-muted-foreground text-xs">
                  Play audio when phases transition
                </p>
              </div>
              <Switch
                checked={preferences.soundEnabled && preferences.enabled}
                disabled={!(preferences.enabled && audioAvailable)}
                id="sound-enabled"
                onCheckedChange={toggleSound}
              />
            </div>

            {preferences.soundEnabled && preferences.enabled && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="volume">Volume</Label>
                  <span className="text-muted-foreground text-xs">
                    {Math.round(preferences.volume * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                  <Slider
                    className="flex-1"
                    id="volume"
                    max={1}
                    min={0}
                    onValueChange={([value]) => setVolume(value)}
                    step={0.1}
                    value={[preferences.volume]}
                  />
                  <Volume2 className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            )}

            {!audioAvailable && (
              <p className="text-muted-foreground text-xs">
                Audio is not available in this browser
              </p>
            )}
          </div>

          {/* Notification Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="notification-enabled">
                  Browser Notifications
                </Label>
                <p className="text-muted-foreground text-xs">
                  Show browser notifications for phase transitions
                </p>
              </div>
              <Switch
                checked={preferences.notificationEnabled && preferences.enabled}
                disabled={!preferences.enabled}
                id="notification-enabled"
                onCheckedChange={toggleNotifications}
              />
            </div>

            {!hasNotificationPermission && (
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs">
                  Browser notifications are disabled. Click to enable:
                </p>
                <Button
                  className="w-full"
                  onClick={requestPermission}
                  size="sm"
                  variant="outline"
                >
                  {hasNotificationPermission ? (
                    <>
                      <Bell className="mr-2 h-4 w-4" />
                      Notifications Enabled
                    </>
                  ) : (
                    <>
                      <BellOff className="mr-2 h-4 w-4" />
                      Enable Notifications
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
