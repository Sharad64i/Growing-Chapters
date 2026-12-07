import type { DomainModule } from "@/types/domain";

export const learningModule: DomainModule = {
  key: "learning",
  name: "Personalised Learning",
  summary:
    "Adaptive learning roadmaps that connect goals, practice and teacher guidance.",
  status: "planned",
  capabilities: [
    "Goal-based learning roadmaps",
    "Recommended resources and practice",
    "Teacher review and adjustment",
    "Progress reflections and next steps",
  ],
};
