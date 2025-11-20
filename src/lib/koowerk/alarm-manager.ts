/**
 * Alarm Manager - Handles audio alarms and browser notifications
 * for phase transitions in focus flows
 */

export type AlarmType =
  | "work-end"
  | "break-end"
  | "flow-complete"
  | "phase-start";

type AlarmSound = {
  url: string;
  volume?: number;
};

const ALARM_SOUNDS: Record<AlarmType, AlarmSound> = {
  "work-end": {
    url: "/sounds/work-end.wav",
    volume: 0.7,
  },
  "break-end": {
    url: "/sounds/break-end.wav",
    volume: 0.6,
  },
  "flow-complete": {
    url: "/sounds/flow-complete.wav",
    volume: 0.8,
  },
  "phase-start": {
    url: "/sounds/phase-start.wav",
    volume: 0.5,
  },
};

/**
 * Plays an alarm sound
 */
export function playAlarmSound(
  type: AlarmType,
  volume?: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const sound = ALARM_SOUNDS[type];
    const audio = new Audio(sound.url);
    audio.volume = volume !== undefined ? volume : (sound.volume ?? 0.7);

    audio.onended = () => {
      resolve();
    };

    audio.onerror = (error) => {
      console.error("Error playing alarm sound:", error);
      reject(error);
    };

    audio.play().catch((error) => {
      console.error("Error playing alarm:", error);
      // Don't reject - just log the error (user might have muted audio)
      resolve();
    });
  });
}

/**
 * Requests browser notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) {
    console.warn("This browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission === "denied") {
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === "granted";
}

/**
 * Shows a browser notification
 */
export async function showNotification(
  title: string,
  options?: NotificationOptions
): Promise<void> {
  if (!("Notification" in window)) {
    return;
  }

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) {
    return;
  }

  try {
    const notification = new Notification(title, {
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      ...options,
    });

    // Auto-close after 5 seconds
    setTimeout(() => {
      notification.close();
    }, 5000);
  } catch (error) {
    console.error("Error showing notification:", error);
  }
}

/**
 * Triggers both sound and notification for a phase transition
 */
export async function triggerPhaseAlarm(
  type: AlarmType,
  phaseName: string,
  options?: {
    soundVolume?: number;
    notificationTitle?: string;
    notificationBody?: string;
    playSound?: boolean;
    showNotification?: boolean;
  }
): Promise<void> {
  const {
    soundVolume,
    notificationTitle,
    notificationBody,
    playSound = true,
    showNotification: shouldShowNotification = true,
  } = options || {};

  const promises: Promise<void>[] = [];

  if (playSound) {
    promises.push(playAlarmSound(type, soundVolume));
  }

  if (shouldShowNotification) {
    const title =
      notificationTitle || getDefaultNotificationTitle(type, phaseName);
    const body =
      notificationBody || getDefaultNotificationBody(type, phaseName);
    promises.push(showNotification(title, { body }));
  }

  await Promise.allSettled(promises);
}

/**
 * Gets default notification title based on alarm type
 */
function getDefaultNotificationTitle(
  type: AlarmType,
  phaseName: string
): string {
  switch (type) {
    case "work-end":
      return "Work Block Complete! 🎉";
    case "break-end":
      return "Break Time Over";
    case "flow-complete":
      return "Flow Complete! 🏆";
    case "phase-start":
      return `Starting: ${phaseName}`;
    default:
      return "Phase Update";
  }
}

/**
 * Gets default notification body based on alarm type
 */
function getDefaultNotificationBody(
  type: AlarmType,
  phaseName: string
): string {
  switch (type) {
    case "work-end":
      return "Great work! Time for a break.";
    case "break-end":
      return "Break's over! Ready to get back to work?";
    case "flow-complete":
      return "Congratulations on completing the flow!";
    case "phase-start":
      return `Starting ${phaseName}. Let's go!`;
    default:
      return "Phase transition";
  }
}

/**
 * Checks if audio is available and not muted
 */
export function isAudioAvailable(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const audio = new Audio();
    return (
      audio.canPlayType("audio/mpeg") !== "" ||
      audio.canPlayType("audio/wav") !== ""
    );
  } catch {
    return false;
  }
}
