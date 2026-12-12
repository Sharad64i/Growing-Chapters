import { describe, expect, it } from "vitest";

import { draftAnswerFeedback, draftModelAnswer } from "@/features/examinations/server/ai-service";

describe("ai-service (unconfigured)", () => {
  it("returns manual-review draft for model answers when AI is not configured", async () => {
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;

    const result = await draftModelAnswer({
      questionPrompt: "What is 2+2?",
      maxMarks: 2,
    });

    expect(result.needsManualReview).toBe(true);
    expect(result.provider).toBe("none");
  });

  it("returns manual-review feedback when student answer is missing", async () => {
    process.env.AI_PROVIDER = "openai-compatible";
    process.env.AI_API_KEY = "test-key";

    const result = await draftAnswerFeedback({
      questionPrompt: "Explain photosynthesis.",
      maxMarks: 5,
      studentAnswerText: "   ",
    });

    expect(result.needsManualReview).toBe(true);
    expect(result.suggestedMarks).toBeNull();

    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
  });
});
