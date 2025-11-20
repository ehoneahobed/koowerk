import { z } from "zod";

/**
 * Schema for creating a new pod
 */
export const createPodSchema = z.object({
  name: z
    .string()
    .min(1, "Pod name is required")
    .max(100, "Pod name is too long"),
  maxMembers: z
    .number()
    .int("Max members must be an integer")
    .min(2, "Pod must have at least 2 members")
    .max(20, "Pod cannot have more than 20 members"),
});

export type CreatePodFormValues = z.infer<typeof createPodSchema>;

/**
 * Schema for updating pod settings
 */
export const updatePodSchema = z.object({
  name: z
    .string()
    .min(1, "Pod name is required")
    .max(100, "Pod name is too long")
    .optional(),
  maxMembers: z
    .number()
    .int("Max members must be an integer")
    .min(2, "Pod must have at least 2 members")
    .max(20, "Pod cannot have more than 20 members")
    .optional(),
  focusMusicUrl: z
    .union([
      z.string().url("Must be a valid URL").max(500, "URL is too long"),
      z.literal(""), // Allow empty string to clear the URL
    ])
    .optional(),
  todayRitualFocusTrack: z
    .string()
    .max(200, "Focus track is too long")
    .optional()
    .nullable(),
  todayRitualPrompt: z
    .string()
    .max(500, "Prompt is too long")
    .optional()
    .nullable(),
  todayRitualIntention: z
    .string()
    .max(500, "Intention is too long")
    .optional()
    .nullable(),
});

export type UpdatePodFormValues = z.infer<typeof updatePodSchema>;

/**
 * Schema for creating a check-in (now session-based)
 */
export const createCheckinSchema = z.object({
  podId: z.string().min(1, "Pod ID is required"),
  focusSessionId: z.string().min(1, "Focus session ID is required"),
  message: z
    .string()
    .min(1, "Check-in message is required")
    .max(500, "Check-in message is too long"),
});

export type CreateCheckinFormValues = z.infer<typeof createCheckinSchema>;

/**
 * Schema for starting a focus session
 */
export const startSessionSchema = z.object({
  duration: z.enum(["25", "50", "90"], {
    message: "Duration must be 25, 50, or 90 minutes",
  }),
  podId: z.string().optional(),
  isShared: z.boolean().default(false), // Whether to start a shared pod session
  // Session-specific settings (override POD defaults)
  focusMusicUrl: z
    .union([
      z.string().url("Must be a valid URL").max(500, "URL is too long"),
      z.literal(""), // Allow empty string to clear the URL
    ])
    .optional(),
  ritualFocusTrack: z
    .string()
    .max(200, "Focus track is too long")
    .optional()
    .nullable(),
  ritualPrompt: z.string().max(500, "Prompt is too long").optional().nullable(),
  ritualIntention: z
    .string()
    .max(500, "Intention is too long")
    .optional()
    .nullable(),
});

export type StartSessionFormValues = z.infer<typeof startSessionSchema>;

/**
 * Schema for joining an existing shared session
 */
export const joinSessionSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
});

export type JoinSessionFormValues = z.infer<typeof joinSessionSchema>;

/**
 * Schema for submitting session outcome
 */
export const submitOutcomeSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  outcome: z
    .string()
    .min(1, "Outcome is required")
    .max(500, "Outcome must be 1-2 sentences (max 500 characters)"),
});

export type SubmitOutcomeFormValues = z.infer<typeof submitOutcomeSchema>;

/**
 * Schema for ending a session
 */
export const endSessionSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
});

export type EndSessionFormValues = z.infer<typeof endSessionSchema>;

/**
 * Schema for updating profile with timezone
 */
export const updateProfileWithTimezoneSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name is too long")
    .optional(),
  timezone: z.string().min(1, "Timezone is required"),
});

export type UpdateProfileWithTimezoneFormValues = z.infer<
  typeof updateProfileWithTimezoneSchema
>;

/**
 * Schema for creating a focus flow phase
 */
export const createFlowPhaseSchema = z.object({
  type: z.enum(["ice-breaker", "check-in", "work", "break", "share", "custom"]),
  name: z
    .string()
    .min(1, "Phase name is required")
    .max(100, "Phase name is too long"),
  description: z.string().max(500, "Description is too long").optional(),
  prompt: z.string().max(500, "Prompt is too long").optional(),
  duration: z
    .number()
    .int("Duration must be an integer")
    .min(1, "Duration must be at least 1 minute")
    .max(180, "Duration cannot exceed 180 minutes"),
  order: z.number().int("Order must be an integer").min(0),
  musicUrl: z
    .string()
    .url("Must be a valid URL")
    .max(500, "URL is too long")
    .optional(),
});

export type CreateFlowPhaseFormValues = z.infer<typeof createFlowPhaseSchema>;

/**
 * Schema for creating a focus flow
 */
export const createFlowSchema = z.object({
  podId: z.string().min(1, "Pod ID is required"),
  templateId: z.string().optional(),
  name: z
    .string()
    .min(1, "Flow name is required")
    .max(100, "Flow name is too long"),
  description: z.string().max(500, "Description is too long").optional(),
  phases: z
    .array(createFlowPhaseSchema)
    .min(1, "Flow must have at least one phase"),
});

export type CreateFlowFormValues = z.infer<typeof createFlowSchema>;

/**
 * Schema for updating a focus flow
 */
export const updateFlowSchema = z.object({
  name: z
    .string()
    .min(1, "Flow name is required")
    .max(100, "Flow name is too long")
    .optional(),
  description: z.string().max(500, "Description is too long").optional(),
  phases: z
    .array(createFlowPhaseSchema)
    .min(1, "Flow must have at least one phase")
    .optional(),
});

export type UpdateFlowFormValues = z.infer<typeof updateFlowSchema>;

/**
 * Schema for starting a focus flow instance
 */
export const startFlowInstanceSchema = z.object({
  flowId: z.string().min(1, "Flow ID is required"),
  podId: z.string().optional(),
});

export type StartFlowInstanceFormValues = z.infer<
  typeof startFlowInstanceSchema
>;

/**
 * Schema for joining a focus flow instance
 */
export const joinFlowInstanceSchema = z.object({
  instanceId: z.string().min(1, "Instance ID is required"),
});

export type JoinFlowInstanceFormValues = z.infer<typeof joinFlowInstanceSchema>;

/**
 * Schema for submitting phase response
 */
export const submitPhaseResponseSchema = z.object({
  instanceId: z.string().min(1, "Instance ID is required"),
  phaseId: z.string().min(1, "Phase ID is required"),
  response: z.string().max(1000, "Response is too long"),
});

export type SubmitPhaseResponseFormValues = z.infer<
  typeof submitPhaseResponseSchema
>;

/**
 * Schema for submitting phase outcome
 */
export const submitPhaseOutcomeSchema = z.object({
  instanceId: z.string().min(1, "Instance ID is required"),
  phaseId: z.string().min(1, "Phase ID is required"),
  outcome: z.string().max(1000, "Outcome is too long"),
});

export type SubmitPhaseOutcomeFormValues = z.infer<
  typeof submitPhaseOutcomeSchema
>;

/**
 * Schema for progressing to next phase (pod leader only)
 */
export const progressToNextPhaseSchema = z.object({
  instanceId: z.string().min(1, "Instance ID is required"),
});

export type ProgressToNextPhaseFormValues = z.infer<
  typeof progressToNextPhaseSchema
>;

/**
 * Schema for ending a flow instance
 */
export const endFlowInstanceSchema = z.object({
  instanceId: z.string().min(1, "Instance ID is required"),
});

export type EndFlowInstanceFormValues = z.infer<typeof endFlowInstanceSchema>;

/**
 * Schema for recurrence pattern in scheduled sessions
 */
export const recurrencePatternSchema = z.object({
  type: z.enum(["daily", "weekly", "monthly"]),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(), // 0 = Sunday, 6 = Saturday
  interval: z.number().int().min(1).optional(), // e.g., every 2 weeks
  endDate: z.date().optional(), // Optional end date for recurring sessions
});

export type RecurrencePatternFormValues = z.infer<
  typeof recurrencePatternSchema
>;

/**
 * Schema for creating a scheduled session
 */
export const createScheduledSessionSchema = z.object({
  podId: z.string().min(1, "Pod ID is required"),
  flowId: z.string().optional(), // Optional - can be regular session or flow-based
  scheduledStartAt: z.date({
    message: "Scheduled start time is required",
  }),
  duration: z
    .number()
    .int("Duration must be an integer")
    .min(1, "Duration must be at least 1 minute")
    .max(480, "Duration cannot exceed 8 hours"), // 8 hours max
  recurrencePattern: recurrencePatternSchema.optional(),
  focusMusicUrl: z
    .union([
      z.string().url("Must be a valid URL").max(500, "URL is too long"),
      z.literal(""), // Allow empty string to clear the URL
    ])
    .optional(),
  ritualFocusTrack: z
    .string()
    .max(200, "Focus track is too long")
    .optional()
    .nullable(),
  ritualPrompt: z.string().max(500, "Prompt is too long").optional().nullable(),
  ritualIntention: z
    .string()
    .max(500, "Intention is too long")
    .optional()
    .nullable(),
});

export type CreateScheduledSessionFormValues = z.infer<
  typeof createScheduledSessionSchema
>;

/**
 * Schema for updating a scheduled session
 */
export const updateScheduledSessionSchema = z.object({
  scheduledStartAt: z.date().optional(),
  duration: z
    .number()
    .int("Duration must be an integer")
    .min(1, "Duration must be at least 1 minute")
    .max(480, "Duration cannot exceed 8 hours")
    .optional(),
  recurrencePattern: recurrencePatternSchema.optional().nullable(),
  isActive: z.boolean().optional(),
  focusMusicUrl: z
    .union([
      z.string().url("Must be a valid URL").max(500, "URL is too long"),
      z.literal(""), // Allow empty string to clear the URL
    ])
    .optional(),
  ritualFocusTrack: z
    .string()
    .max(200, "Focus track is too long")
    .optional()
    .nullable(),
  ritualPrompt: z.string().max(500, "Prompt is too long").optional().nullable(),
  ritualIntention: z
    .string()
    .max(500, "Intention is too long")
    .optional()
    .nullable(),
});

export type UpdateScheduledSessionFormValues = z.infer<
  typeof updateScheduledSessionSchema
>;

/**
 * Schema for reacting to a check-in
 */
export const reactToCheckinSchema = z.object({
  checkinId: z.string().min(1, "Check-in ID is required"),
  emoji: z.enum(["👍", "❤️", "🔥", "💪", "🎉", "✨"], {
    message: "Invalid emoji. Must be one of: 👍, ❤️, 🔥, 💪, 🎉, ✨",
  }),
});

export type ReactToCheckinFormValues = z.infer<typeof reactToCheckinSchema>;
