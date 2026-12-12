-- Sample data for Goal 8 Phase 1 (exam evaluation foundation).
-- Run manually against local/dev DB after supabase/seed.sql:
--   Get-Content -Raw supabase/seed_exam_evaluation_sample.sql | docker exec -i supabase_db_Growing psql -U postgres -d postgres -v ON_ERROR_STOP=1
--
-- Uses seeded Next Chapter IDs (school 111..., year 222..., Class 8 B, Maya).

begin;

insert into public.exams (
  id, school_id, academic_year_id, name, exam_type, description,
  starts_on, ends_on, published_at
) values (
  'eeeeeeee-1000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  'Sample Mathematics Evaluation',
  'unit',
  'Sample exam for answer-sheet evaluation and choice-rule calculation.',
  '2026-09-10',
  '2026-09-10',
  now()
)
on conflict (id) do nothing;

insert into public.exam_schedules (
  id, school_id, exam_id, academic_year_id, class_id, section_id,
  subject_id, exam_date, start_time, end_time, room, max_marks, passing_marks,
  evaluation_published_at
) values (
  'ffffffff-1000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'eeeeeeee-1000-4000-8000-000000000001',
  '22222222-2222-4222-8222-222222222222',
  '40000000-0000-4000-8000-000000000008',
  '44a212d8-f2b5-49ad-8ac3-1085abdd82db',
  '60000000-0000-4000-8000-000000000002',
  '2026-09-10',
  '09:00',
  '10:30',
  'Room 8B',
  25,
  10,
  now()
)
on conflict (id) do nothing;

-- Choice rule sample: answer best 3 of 4 in Section A (5 marks each) + Q5 compulsory (10 marks).
insert into public.exam_questions (
  id, school_id, exam_id, exam_schedule_id, section_label, question_number,
  sub_question_label, display_order, prompt_text, max_marks, topic,
  choice_group_key, choice_group_required_count
) values
  ('99999999-1000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', 'Section A', 1, null, 1, 'Simplify: 3x + 5x - 2x', 5, 'Algebra', 'A-choice', 3),
  ('99999999-1000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', 'Section A', 2, null, 2, 'Solve: 2y + 6 = 18', 5, 'Algebra', 'A-choice', 3),
  ('99999999-1000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', 'Section A', 3, null, 3, 'Find the area of a rectangle with length 8 cm and width 3 cm.', 5, 'Mensuration', 'A-choice', 3),
  ('99999999-1000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', 'Section A', 4, null, 4, 'Write the fraction 3/4 as a percentage.', 5, 'Fractions', 'A-choice', 3),
  ('99999999-1000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', 'Section B', 5, null, 5, 'A shop sells 3 notebooks for Rs 45. How much will 7 notebooks cost? Show steps.', 10, 'Ratio and proportion', null, null)
on conflict (id) do nothing;

insert into public.exam_question_model_answers (
  id, school_id, exam_schedule_id, question_id, draft_answer, marking_points, status, approved_at
) values
  ('aaaaaaaa-1000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'ffffffff-1000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000001', '3x + 5x - 2x = 6x', 'Combine like terms correctly (5 marks).', 'approved', now()),
  ('aaaaaaaa-1000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'ffffffff-1000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000002', '2y = 12, y = 6', 'Transpose 6 (2), divide by 2 (2), final answer (1).', 'approved', now()),
  ('aaaaaaaa-1000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'ffffffff-1000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000003', 'Area = 8 x 3 = 24 sq cm', 'Formula/use of multiplication (3), correct answer with unit (2).', 'approved', now()),
  ('aaaaaaaa-1000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'ffffffff-1000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000004', '3/4 = 75%', 'Convert fraction to percentage correctly (5).', 'approved', now()),
  ('aaaaaaaa-1000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'ffffffff-1000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000005', 'Cost of 1 notebook = 45/3 = 15. Cost of 7 notebooks = 15 x 7 = 105.', 'Unit cost (4), multiplication (4), final answer (2).', 'approved', now())
on conflict (id) do nothing;

-- Sample evaluation for Maya (best 3 of 4: Q2 is lowest and should be ignored by calculation).
insert into public.exam_question_evaluations (
  id, school_id, exam_id, exam_schedule_id, student_id, question_id,
  awarded_marks, status, what_was_correct, what_was_wrong, how_to_improve
) values
  ('bbbbbbbb-1000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000001', 5, 'marked', 'All like terms combined correctly.', null, 'Keep showing the combining step clearly.'),
  ('bbbbbbbb-1000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000002', 2, 'marked', 'You transposed 6 correctly.', 'Final division was incorrect.', 'Revise solving one-step linear equations.'),
  ('bbbbbbbb-1000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000003', 4, 'marked', 'Correct formula and multiplication.', 'Unit was missing in the final answer.', 'Always write units in mensuration answers.'),
  ('bbbbbbbb-1000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000004', 3, 'marked', 'Conversion method was partly correct.', 'Percentage calculation stopped before the final step.', 'Practice fraction-to-percentage conversions.'),
  ('bbbbbbbb-1000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'eeeeeeee-1000-4000-8000-000000000001', 'ffffffff-1000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '99999999-1000-4000-8000-000000000005', 8, 'marked', 'Unitary method and final answer were clear.', 'One intermediate step was not labelled.', 'Label each step to avoid losing method marks.')
on conflict (id) do nothing;

commit;
