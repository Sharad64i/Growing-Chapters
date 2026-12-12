import { z } from "zod";

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max).nullable(),
  );

const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max);

export const examQuestionSchema = z
  .object({
    exam_id: z.string().uuid(),
    exam_schedule_id: z.string().uuid(),
    section_label: optionalText(40),
    question_number: z.coerce.number().int().min(1).max(500),
    sub_question_label: optionalText(20),
    display_order: z.coerce.number().int().min(1).max(5000),
    prompt_text: requiredText(5000, "Enter the question text."),
    max_marks: z.coerce.number().min(0.5).max(1000),
    topic: optionalText(160),
    choice_group_key: optionalText(80),
    choice_group_required_count: z.preprocess(
      (value) => (value === "" || value == null ? null : value),
      z.coerce.number().int().min(1).max(100).nullable(),
    ),
  })
  .superRefine((values, context) => {
    const hasKey = !!values.choice_group_key;
    const hasCount = values.choice_group_required_count != null;
    if (hasKey !== hasCount) {
      context.addIssue({
        code: "custom",
        path: ["choice_group_required_count"],
        message: "Set both choice group key and required count, or leave both empty.",
      });
    }
  });

export type ExamQuestionInput = z.infer<typeof examQuestionSchema>;

export const modelAnswerSchema = z.object({
  question_id: z.string().uuid(),
  exam_schedule_id: z.string().uuid(),
  draft_answer: optionalText(10000),
  marking_points: optionalText(10000),
  status: z.enum(["draft", "edited", "approved"]),
});

export type ModelAnswerInput = z.infer<typeof modelAnswerSchema>;

export const questionEvaluationSchema = z.object({
  exam_schedule_id: z.string().uuid(),
  student_id: z.string().uuid(),
  question_id: z.string().uuid(),
  awarded_marks: z.preprocess(
    (value) => (value === "" || value == null ? null : value),
    z.coerce.number().min(0).max(1000).nullable(),
  ),
  status: z.enum(["not_started", "pending", "marked", "needs_manual_review"]),
  teacher_comment: optionalText(2000),
  what_was_correct: optionalText(2000),
  what_was_wrong: optionalText(2000),
  how_to_improve: optionalText(2000),
  reason: optionalText(1000),
});

export type QuestionEvaluationInputSchema = z.infer<typeof questionEvaluationSchema>;

export const answerSheetUploadSchema = z.object({
  exam_id: z.string().uuid(),
  exam_schedule_id: z.string().uuid(),
  student_id: z.string().uuid(),
  kind: z.enum(["original", "checked"]),
});

export type AnswerSheetUploadInput = z.infer<typeof answerSheetUploadSchema>;

export const pageMappingSchema = z.object({
  exam_schedule_id: z.string().uuid(),
  student_id: z.string().uuid(),
  question_id: z.string().uuid(),
  answer_sheet_page_id: z.string().uuid(),
});
