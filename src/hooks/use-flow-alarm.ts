"use client";

import { useEffect, useRef, useState } from "react";
import {
  type AlarmType,
  isAudioAvailable,
  requestNotificationPermission,
  triggerPhaseAlarm,
} from "@/lib/koowerk/alarm-manager";

type AlarmPreferences = {
  enabled: boolean;
  soundEnabled: boolean;
  notificationEnabled: boolean;
  volume: number;
};

const DEFAULT_PREFERENCES: AlarmPreferences = {
  enabled: true,
  soundEnabled: true,
  notificationEnabled: true,
  volume: 0.7,
};

/**
 * Hook for managing flow alarms
 */
export function useFlowAlarm() {
  const [preferences, setPreferences] = useState<AlarmPreferences>(() => {
    if (typeof window === "undefined") {
      return DEFAULT_PREFERENCES;
    }

    try {
      const stored = localStorage.getItem("flow-alarm-preferences");
      if (stored) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
      }
    } catch {
      // Ignore parse errors
    }

    return DEFAULT_PREFERENCES;
  });

  const [hasNotificationPermission, setHasNotificationPermission] =
    useState(false);
  const audioAvailableRef = useRef(isAudioAvailable());

  // Check notification permission on mount
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if ("Notification" in window) {
      setHasNotificationPermission(Notification.permission === "granted");
    }
  }, []);

  // Save preferences to localStorage
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      localStorage.setItem(
        "flow-alarm-preferences",
        JSON.stringify(preferences)
      );
    } catch {
      // Ignore storage errors
    }
  }, [preferences]);

  /**
   * Triggers an alarm for a phase transition
   */
  const triggerAlarm = async (
    type: AlarmType,
    phaseName: string,
    options?: {
      customTitle?: string;
      customBody?: string;
    }
  ) => {
    if (!preferences.enabled) {
      return;
    }

    await triggerPhaseAlarm(type, phaseName, {
      soundVolume: preferences.volume,
      playSound: preferences.soundEnabled && audioAvailableRef.current,
      showNotification:
        preferences.notificationEnabled && hasNotificationPermission,
      notificationTitle: options?.customTitle,
      notificationBody: options?.customBody,
    });
  };

  /**
   * Requests notification permission
   */
  const requestPermission = async () => {
    const granted = await requestNotificationPermission();
    setHasNotificationPermission(granted);
    return granted;
  };

  /**
   * Updates alarm preferences
   */
  const updatePreferences = (updates: Partial<AlarmPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...updates }));
  };

  /**
   * Toggles alarm on/off
   */
  const toggleAlarm = () => {
    setPreferences((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  /**
   * Toggles sound on/off
   */
  const toggleSound = () => {
    setPreferences((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  /**
   * Toggles notifications on/off
   */
  const toggleNotifications = () => {
    setPreferences((prev) => ({
      ...prev,
      notificationEnabled: !prev.notificationEnabled,
    }));
  };

  /**
   * Sets alarm volume
   */
  const setVolume = (volume: number) => {
    setPreferences((prev) => ({
      ...prev,
      volume: Math.max(0, Math.min(1, volume)),
    }));
  };

  return {
    preferences,
    hasNotificationPermission,
    audioAvailable: audioAvailableRef.current,
    triggerAlarm,
    requestPermission,
    updatePreferences,
    toggleAlarm,
    toggleSound,
    toggleNotifications,
    setVolume,
  };
}
