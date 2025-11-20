/**
 * Default Focus Flow Templates
 * These are pre-built ritual templates that pods can use
 */

export type PhaseType =
  | "ice-breaker"
  | "check-in"
  | "work"
  | "break"
  | "share"
  | "custom";

export type FlowPhase = {
  type: PhaseType;
  name: string;
  description?: string;
  prompt?: string;
  duration: number; // in minutes
  order: number;
  musicUrl?: string;
};

export type FlowTemplate = {
  name: string;
  description: string;
  icon?: string;
  phases: FlowPhase[];
};

/**
 * Template 1: Classic Deep Work Cycle
 * Ice Breaker → Check-in → Work Block #1 → Break → Work Block #2 → Share Outcomes
 */
export const classicDeepWorkTemplate: FlowTemplate = {
  name: "Classic Deep Work Cycle",
  description:
    "A structured deep work session with ice breaker, intention setting, two work blocks, and outcome sharing",
  icon: "🔥",
  phases: [
    {
      type: "ice-breaker",
      name: "Ice Breaker",
      description: "Quick introduction to get everyone engaged",
      prompt: "Share one thing you're excited to work on today",
      duration: 2,
      order: 1,
    },
    {
      type: "check-in",
      name: "Focus Intention",
      description: "Set your intention for this session",
      prompt: "What's your focus intention for this session?",
      duration: 3,
      order: 2,
    },
    {
      type: "work",
      name: "Work Block #1",
      description: "First deep work session",
      prompt: "Time to focus! Put away distractions and dive in.",
      duration: 45,
      order: 3,
    },
    {
      type: "break",
      name: "Break",
      description: "Take a well-deserved break",
      prompt: "Step away, stretch, hydrate. You've earned it!",
      duration: 10,
      order: 4,
    },
    {
      type: "work",
      name: "Work Block #2",
      description: "Second deep work session",
      prompt: "Back to focus! Continue where you left off.",
      duration: 45,
      order: 5,
    },
    {
      type: "share",
      name: "Achievements Round",
      description: "Share what you accomplished",
      prompt: "What did you achieve in this session?",
      duration: 10,
      order: 6,
    },
  ],
};

/**
 * Template 2: Sprint Mode
 * Quick intro → 25-50 min work → Lightning share → Optional bonus round
 */
export const sprintModeTemplate: FlowTemplate = {
  name: "Sprint Mode",
  description:
    "Fast-paced focused sprints perfect for quick wins and momentum building",
  icon: "⚡",
  phases: [
    {
      type: "ice-breaker",
      name: "Quick Intro",
      description: "Brief check-in",
      prompt: "What's your sprint goal?",
      duration: 2,
      order: 1,
    },
    {
      type: "work",
      name: "Sprint Work",
      description: "Intense focused work",
      prompt: "Go! Push hard and stay focused.",
      duration: 25,
      order: 2,
    },
    {
      type: "share",
      name: "Lightning Share",
      description: "Quick wins round",
      prompt: "Share one thing you completed!",
      duration: 5,
      order: 3,
    },
  ],
};

/**
 * Template 3: The Creator Flow
 * Share creation goal → 90 min deep creation → Demo/Progress share
 */
export const creatorFlowTemplate: FlowTemplate = {
  name: "The Creator Flow",
  description:
    "Designed for creators, artists, and makers who need extended time for deep creative work",
  icon: "🎨",
  phases: [
    {
      type: "check-in",
      name: "Creation Goal",
      description: "Set your creation intention",
      prompt: "What are you creating today? Share your goal.",
      duration: 5,
      order: 1,
    },
    {
      type: "work",
      name: "Deep Creation",
      description: "Extended creative work session",
      prompt: "Time to create! Let your creativity flow.",
      duration: 90,
      order: 2,
    },
    {
      type: "share",
      name: "Demo & Progress",
      description: "Show what you created",
      prompt:
        "Share your creation or progress! Screenshot, photo, or description.",
      duration: 10,
      order: 3,
    },
  ],
};

/**
 * Template 4: Student Study Session
 * What you're studying → 50 min focused reading → Discussion break → 50 min practice → Reflection
 */
export const studentStudyTemplate: FlowTemplate = {
  name: "Student Study Session",
  description:
    "Perfect for students who need structured study time with breaks and reflection",
  icon: "📚",
  phases: [
    {
      type: "check-in",
      name: "Study Focus",
      description: "What are you studying?",
      prompt: "What subject or topic are you focusing on today?",
      duration: 3,
      order: 1,
    },
    {
      type: "work",
      name: "Focused Reading",
      description: "Deep reading and note-taking",
      prompt: "Dive into your materials. Take notes as you go.",
      duration: 50,
      order: 2,
    },
    {
      type: "break",
      name: "Discussion Break",
      description: "Discuss what you learned",
      prompt: "Share one key concept you just learned or understood.",
      duration: 10,
      order: 3,
    },
    {
      type: "work",
      name: "Practice Session",
      description: "Apply what you learned",
      prompt: "Time to practice! Work through problems or exercises.",
      duration: 50,
      order: 4,
    },
    {
      type: "share",
      name: "Reflection",
      description: "What did you understand?",
      prompt: "What did you understand today? What's still unclear?",
      duration: 10,
      order: 5,
    },
  ],
};

/**
 * Template 5: Bootcamp Challenge
 * Warm-up → 25 min work → 5 min break → 25 min work → 5 min break → 25 min work → Share learnings
 */
export const bootcampChallengeTemplate: FlowTemplate = {
  name: "Bootcamp Challenge",
  description:
    "High-intensity work blocks with short breaks - perfect for learning and skill building",
  icon: "💪",
  phases: [
    {
      type: "ice-breaker",
      name: "Warm-up",
      description: "Get ready to work",
      prompt: "What challenge are you tackling today?",
      duration: 2,
      order: 1,
    },
    {
      type: "work",
      name: "Work Block #1",
      description: "First focused sprint",
      prompt: "Let's go! First sprint starts now.",
      duration: 25,
      order: 2,
    },
    {
      type: "break",
      name: "Quick Break",
      description: "Short recovery",
      prompt: "Quick break - stretch and breathe.",
      duration: 5,
      order: 3,
    },
    {
      type: "work",
      name: "Work Block #2",
      description: "Second focused sprint",
      prompt: "Back at it! Second sprint.",
      duration: 25,
      order: 4,
    },
    {
      type: "break",
      name: "Quick Break",
      description: "Short recovery",
      prompt: "Another quick break - you're doing great!",
      duration: 5,
      order: 5,
    },
    {
      type: "work",
      name: "Work Block #3",
      description: "Final focused sprint",
      prompt: "Final push! Last sprint.",
      duration: 25,
      order: 6,
    },
    {
      type: "share",
      name: "Share Learnings",
      description: "What did you learn?",
      prompt: "What did you learn or accomplish in this challenge?",
      duration: 10,
      order: 7,
    },
  ],
};

/**
 * All default templates
 */
export const defaultTemplates: FlowTemplate[] = [
  classicDeepWorkTemplate,
  sprintModeTemplate,
  creatorFlowTemplate,
  studentStudyTemplate,
  bootcampChallengeTemplate,
];

/**
 * Get template by name
 */
export function getTemplateByName(name: string): FlowTemplate | undefined {
  return defaultTemplates.find((t) => t.name === name);
}
