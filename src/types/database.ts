/**
 * Hand-maintained database types for the Day 1 schema.
 *
 * Once the Supabase project is linked, replace this file with generated types:
 *   npx supabase gen types typescript --linked > src/types/database.ts
 *
 * Keep the SQL migrations as the source of truth until then.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AcademicYearStatus =
  | "planned"
  | "active"
  | "completed"
  | "archived";
export type StudentStatus =
  | "active"
  | "graduated"
  | "transferred"
  | "withdrawn"
  | "suspended";
export type TeacherStatus = "active" | "on_leave" | "inactive";
export type GuardianRelationship =
  | "mother"
  | "father"
  | "guardian"
  | "grandparent"
  | "sibling"
  | "other";
export type Gender =
  | "male"
  | "female"
  | "non_binary"
  | "other"
  | "prefer_not_to_say";
export type EnrollmentStatus =
  | "enrolled"
  | "promoted"
  | "repeated"
  | "completed"
  | "transferred"
  | "withdrawn";
export type StudentDocumentType =
  | "birth_certificate"
  | "transfer_certificate"
  | "identity"
  | "medical"
  | "report_card"
  | "other";
export type ExamType =
  | "unit"
  | "monthly"
  | "half_yearly"
  | "pre_board"
  | "practical"
  | "annual"
  | "other";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Timestamped = {
  id: string;
  created_at: string;
  updated_at: string;
};

type WithoutTimestamps<Row extends Timestamped> = Omit<
  Row,
  "id" | "created_at" | "updated_at"
>;

/**
 * Nullable columns may be omitted on insert; Postgres will store null. Making
 * them optional matches how PostgREST treats a missing property.
 */
type NullableOptional<Row> = {
  [K in keyof Row as null extends Row[K] ? never : K]: Row[K];
} & {
  [K in keyof Row as null extends Row[K] ? K : never]?: Row[K];
};

type InsertOf<Row extends Timestamped> = NullableOptional<
  WithoutTimestamps<Row>
> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
};

export type SchoolRow = Timestamped & {
  name: string;
  slug: string;
  short_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  timezone: string;
  locale: string;
  logo_url: string | null;
};

export type UserRow = {
  id: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
};

export type UserProfileRow = {
  user_id: string;
  first_name: string;
  last_name: string;
  display_name: string | null;
  date_of_birth: string | null;
  gender: Gender | null;
  avatar_url: string | null;
  bio: string | null;
  locale: string | null;
  timezone: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type RoleRow = Timestamped & {
  key: string;
  name: string;
  description: string | null;
  is_system: boolean;
};

export type UserRoleRow = Timestamped & {
  user_id: string;
  role_id: string;
  school_id: string | null;
  disabled_at: string | null;
  disabled_by: string | null;
};

export type AcademicYearRow = Timestamped & {
  school_id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
  is_current: boolean;
};

export type CampusRow = Timestamped & {
  school_id: string;
  name: string;
  code: string;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  phone: string | null;
  email: string | null;
  is_primary: boolean;
};

export type ClassRow = Timestamped & {
  school_id: string;
  campus_id: string | null;
  name: string;
  level: number;
  code: string | null;
  description: string | null;
};

export type SectionRow = Timestamped & {
  school_id: string;
  class_id: string;
  academic_year_id: string;
  name: string;
  capacity: number | null;
  room: string | null;
};

export type SubjectRow = Timestamped & {
  school_id: string;
  code: string;
  name: string;
  description: string | null;
  is_elective: boolean;
};

export type StudentRow = Timestamped & {
  school_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  admission_number: string;
  admission_date: string;
  date_of_birth: string;
  gender: Gender;
  class_id: string | null;
  section_id: string | null;
  status: StudentStatus;
  blood_group: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  deleted_at: string | null;
};

export type StudentEnrollmentRow = Timestamped & {
  school_id: string;
  student_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string | null;
  status: EnrollmentStatus;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
};

export type StudentDocumentRow = Timestamped & {
  school_id: string;
  student_id: string;
  title: string;
  document_type: StudentDocumentType;
  storage_path: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
};

export type TeacherRow = Timestamped & {
  school_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  employee_number: string;
  joined_on: string;
  qualification: string | null;
  specialization: string | null;
  status: TeacherStatus;
};

export type TeacherSubjectAssignmentRow = Timestamped & {
  school_id: string;
  teacher_id: string;
  subject_id: string;
  academic_year_id: string;
};

export type TeacherClassAssignmentRow = Timestamped & {
  school_id: string;
  teacher_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  is_class_teacher: boolean;
  academic_year_id: string;
};

export type TimetableEntryRow = Timestamped & {
  school_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: number;
  period_number: number;
  start_time: string;
  end_time: string;
  room: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type TimetableEntryWithRelations = TimetableEntryRow & {
  className: string;
  sectionName: string | null;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  academicYearName: string;
};

export type ExamRow = Timestamped & {
  school_id: string;
  academic_year_id: string;
  name: string;
  exam_type: ExamType;
  description: string | null;
  starts_on: string;
  ends_on: string;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type ExamScheduleRow = Timestamped & {
  school_id: string;
  exam_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room: string | null;
  max_marks: number;
  passing_marks: number | null;
  evaluation_published_at: string | null;
  evaluation_published_by: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type ExamQuestionRow = Timestamped & {
  school_id: string;
  exam_id: string;
  exam_schedule_id: string;
  section_label: string | null;
  question_number: number;
  sub_question_label: string | null;
  parent_question_id: string | null;
  display_order: number;
  prompt_text: string;
  max_marks: number;
  topic: string | null;
  choice_group_key: string | null;
  choice_group_required_count: number | null;
  created_by: string | null;
  updated_by: string | null;
};

export type ExamQuestionModelAnswerStatus = 'draft' | 'edited' | 'approved';

export type ExamQuestionModelAnswerRow = Timestamped & {
  school_id: string;
  exam_schedule_id: string;
  question_id: string;
  draft_answer: string | null;
  marking_points: string | null;
  status: ExamQuestionModelAnswerStatus;
  ai_provider: string | null;
  ai_model: string | null;
  ai_confidence: number | null;
  ai_drafted_at: string | null;
  drafted_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
};

export type ExamAnswerSheetKind = 'original' | 'checked';

export type ExamAnswerSheetRow = Timestamped & {
  school_id: string;
  exam_id: string;
  exam_schedule_id: string;
  student_id: string;
  kind: ExamAnswerSheetKind;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  page_count: number | null;
  uploaded_by: string | null;
};

export type ExamAnswerSheetPageRow = Timestamped & {
  school_id: string;
  answer_sheet_id: string;
  page_number: number;
  storage_path: string | null;
  rotation_degrees: number;
};

export type ExamQuestionEvaluationStatus =
  | 'not_started'
  | 'pending'
  | 'marked'
  | 'needs_manual_review';

export type ExamQuestionEvaluationRow = Timestamped & {
  school_id: string;
  exam_id: string;
  exam_schedule_id: string;
  student_id: string;
  question_id: string;
  awarded_marks: number | null;
  status: ExamQuestionEvaluationStatus;
  teacher_comment: string | null;
  what_was_correct: string | null;
  what_was_wrong: string | null;
  how_to_improve: string | null;
  ai_suggested_marks: number | null;
  ai_feedback: string | null;
  ai_confidence: number | null;
  ai_status: 'draft' | 'accepted' | 'edited' | 'rejected' | null;
  evaluated_by: string | null;
  evaluated_at: string | null;
};

export type ExamQuestionPageMappingRow = {
  id: string;
  school_id: string;
  exam_schedule_id: string;
  student_id: string;
  question_id: string;
  answer_sheet_page_id: string;
  created_by: string | null;
  created_at: string;
};

export type ExamMarksAuditRow = {
  id: string;
  school_id: string;
  exam_schedule_id: string;
  student_id: string;
  question_id: string | null;
  evaluation_id: string | null;
  actor_user_id: string | null;
  action: 'mark_created' | 'mark_updated' | 'mark_cleared' | 'recheck_resolved';
  old_marks: number | null;
  new_marks: number | null;
  old_status: string | null;
  new_status: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type ExamRecheckRequestStatus = 'open' | 'under_review' | 'resolved' | 'rejected';

export type ExamEvaluationFlagDismissalRow = {
  id: string;
  school_id: string;
  exam_id: string;
  exam_schedule_id: string;
  flag_key: string;
  student_id: string | null;
  question_id: string | null;
  reason: string;
  dismissed_by: string;
  dismissed_at: string;
};

export type ExamRecheckRequestRow = Timestamped & {
  school_id: string;
  exam_id: string;
  exam_schedule_id: string;
  student_id: string;
  question_id: string;
  evaluation_id: string | null;
  reason: string;
  status: ExamRecheckRequestStatus;
  teacher_reply: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  old_marks: number | null;
  new_marks: number | null;
};

export type ExamMarkRow = Timestamped & {
  school_id: string;
  exam_schedule_id: string;
  student_id: string;
  marks_obtained: number | null;
  is_absent: boolean;
  remarks: string | null;
  recorded_by: string | null;
  updated_by: string | null;
};

export type StudyMaterialType = "document" | "video" | "link" | "note";

export type StudyMaterialRow = Timestamped & {
  school_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  teacher_id: string | null;
  title: string;
  description: string | null;
  material_type: StudyMaterialType;
  storage_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  external_url: string | null;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type HomeworkRow = Timestamped & {
  school_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string | null;
  subject_id: string | null;
  teacher_id: string | null;
  title: string;
  description: string;
  due_at: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime: string | null;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
};

export type HomeworkSubmissionStatus = "submitted" | "reviewed";

export type HomeworkSubmissionRow = Timestamped & {
  school_id: string;
  homework_id: string;
  student_id: string;
  content: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime: string | null;
  submitted_at: string;
  status: HomeworkSubmissionStatus;
  reviewed_at: string | null;
  reviewed_by: string | null;
  feedback: string | null;
};

export type GuardianRow = Timestamped & {
  school_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  occupation: string | null;
  address: string | null;
};

export type StudentGuardianRow = Timestamped & {
  school_id: string;
  student_id: string;
  guardian_id: string;
  relationship: GuardianRelationship;
  is_primary: boolean;
  is_emergency_contact: boolean;
};

export type StudentAssignmentRow = Timestamped & {
  school_id: string;
  student_id: string | null;
  class_id: string | null;
  title: string;
  subject_name: string | null;
  description: string | null;
  due_date: string | null;
  status: "assigned" | "submitted" | "reviewed" | "overdue";
  created_by: string | null;
};

export type AccountInvitationRow = Timestamped & {
  school_id: string;
  profile_type: "teacher" | "student" | "guardian" | "school_admin";
  profile_id: string;
  user_id: string | null;
  email: string;
  role_key: "teacher" | "student" | "parent" | "school_admin";
  status: "pending" | "accepted" | "revoked" | "expired";
  invited_by: string | null;
  last_sent_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
};

export type ParentMessageRow = Timestamped & {
  school_id: string;
  student_id: string | null;
  guardian_id: string | null;
  sender_user_id: string | null;
  sender_role: "school" | "teacher" | "parent" | "administrator";
  subject: string;
  body: string;
};

export type SchoolAnnouncementRow = Timestamped & {
  school_id: string;
  title: string;
  body: string;
  audience: "all" | "parents" | "students" | "staff";
  published_at: string;
  created_by: string | null;
};

export type StudentAttendanceRow = Timestamped & {
  school_id: string;
  student_id: string;
  session_id: string | null;
  attendance_date: string;
  status: "present" | "absent" | "late" | "excused" | "not_marked";
  note: string | null;
  recorded_by: string | null;
  updated_by: string | null;
};

export type AttendanceSessionRow = Timestamped & {
  school_id: string;
  academic_year_id: string;
  class_id: string;
  section_id: string | null;
  attendance_date: string;
  session_label: string;
  status: "draft" | "submitted";
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  submitted_by: string | null;
  submitted_at: string | null;
};

export type AttendanceSessionTeacherRow = {
  session_id: string;
  teacher_id: string;
  school_id: string;
  granted_by: string | null;
  created_at: string;
};

export type StudentAttendanceHistoryRow = {
  id: string;
  school_id: string;
  attendance_id: string | null;
  session_id: string | null;
  student_id: string;
  attendance_date: string;
  action: "create" | "update" | "delete";
  previous_status:
    | "present"
    | "absent"
    | "late"
    | "excused"
    | "not_marked"
    | null;
  new_status:
    | "present"
    | "absent"
    | "late"
    | "excused"
    | "not_marked"
    | null;
  previous_note: string | null;
  new_note: string | null;
  changed_by: string | null;
  changed_at: string;
};

export type StudentResultRow = Timestamped & {
  school_id: string;
  student_id: string;
  academic_year_id: string | null;
  subject_name: string;
  term: string | null;
  assessment_name: string;
  score: number | null;
  max_score: number | null;
  grade: string | null;
  remarks: string | null;
  recorded_by: string | null;
};

export type StudentFeedbackRow = Timestamped & {
  school_id: string;
  student_id: string;
  teacher_name: string | null;
  category: "general" | "academic" | "attendance" | "behaviour" | "report";
  title: string;
  body: string;
  visible_to_parent: boolean;
  created_by: string | null;
};

export type Database = {
  public: {
    Tables: {
      schools: Table<SchoolRow, InsertOf<SchoolRow>, Partial<SchoolRow>>;
      users: Table<
        UserRow,
        Omit<UserRow, "created_at" | "updated_at"> & {
          created_at?: string;
          updated_at?: string;
        },
        Partial<UserRow>
      >;
      user_profiles: Table<
        UserProfileRow,
        Partial<UserProfileRow> & { user_id: string },
        Partial<UserProfileRow>
      >;
      roles: Table<RoleRow, InsertOf<RoleRow>, Partial<RoleRow>>;
      user_roles: Table<UserRoleRow, InsertOf<UserRoleRow>, Partial<UserRoleRow>>;
      academic_years: Table<
        AcademicYearRow,
        InsertOf<AcademicYearRow>,
        Partial<AcademicYearRow>
      >;
      campuses: Table<CampusRow, InsertOf<CampusRow>, Partial<CampusRow>>;
      classes: Table<ClassRow, InsertOf<ClassRow>, Partial<ClassRow>>;
      sections: Table<SectionRow, InsertOf<SectionRow>, Partial<SectionRow>>;
      subjects: Table<SubjectRow, InsertOf<SubjectRow>, Partial<SubjectRow>>;
      students: Table<StudentRow, InsertOf<StudentRow>, Partial<StudentRow>>;
      student_enrollments: Table<
        StudentEnrollmentRow,
        InsertOf<StudentEnrollmentRow>,
        Partial<StudentEnrollmentRow>
      >;
      student_documents: Table<
        StudentDocumentRow,
        InsertOf<StudentDocumentRow>,
        Partial<StudentDocumentRow>
      >;
      teachers: Table<TeacherRow, InsertOf<TeacherRow>, Partial<TeacherRow>>;
      teacher_subject_assignments: Table<
        TeacherSubjectAssignmentRow,
        InsertOf<TeacherSubjectAssignmentRow>,
        Partial<TeacherSubjectAssignmentRow>
      >;
      teacher_class_assignments: Table<
        TeacherClassAssignmentRow,
        InsertOf<TeacherClassAssignmentRow>,
        Partial<TeacherClassAssignmentRow>
      >;
      guardians: Table<GuardianRow, InsertOf<GuardianRow>, Partial<GuardianRow>>;
      student_guardians: Table<
        StudentGuardianRow,
        InsertOf<StudentGuardianRow>,
        Partial<StudentGuardianRow>
      >;
      school_announcements: Table<
        SchoolAnnouncementRow,
        InsertOf<SchoolAnnouncementRow>,
        Partial<SchoolAnnouncementRow>
      >;
      parent_messages: Table<
        ParentMessageRow,
        InsertOf<ParentMessageRow>,
        Partial<ParentMessageRow>
      >;
      account_invitations: Table<
        AccountInvitationRow,
        InsertOf<AccountInvitationRow>,
        Partial<AccountInvitationRow>
      >;
      student_attendance: Table<
        StudentAttendanceRow,
        InsertOf<StudentAttendanceRow>,
        Partial<StudentAttendanceRow>
      >;
      attendance_sessions: Table<
        AttendanceSessionRow,
        InsertOf<AttendanceSessionRow>,
        Partial<AttendanceSessionRow>
      >;
      attendance_session_teachers: Table<
        AttendanceSessionTeacherRow,
        Omit<AttendanceSessionTeacherRow, "created_at"> & {
          created_at?: string;
        },
        Partial<AttendanceSessionTeacherRow>
      >;
      student_attendance_history: Table<
        StudentAttendanceHistoryRow,
        Omit<StudentAttendanceHistoryRow, "id" | "changed_at"> & {
          id?: string;
          changed_at?: string;
        },
        Partial<StudentAttendanceHistoryRow>
      >;
      timetable_entries: Table<
        TimetableEntryRow,
        InsertOf<TimetableEntryRow>,
        Partial<TimetableEntryRow>
      >;
      exams: Table<ExamRow, InsertOf<ExamRow>, Partial<ExamRow>>;
      exam_schedules: Table<
        ExamScheduleRow,
        InsertOf<ExamScheduleRow>,
        Partial<ExamScheduleRow>
      >;
      exam_marks: Table<
        ExamMarkRow,
        InsertOf<ExamMarkRow>,
        Partial<ExamMarkRow>
      >;
      exam_questions: Table<
        ExamQuestionRow,
        InsertOf<ExamQuestionRow>,
        Partial<ExamQuestionRow>
      >;
      exam_question_model_answers: Table<
        ExamQuestionModelAnswerRow,
        InsertOf<ExamQuestionModelAnswerRow>,
        Partial<ExamQuestionModelAnswerRow>
      >;
      exam_answer_sheets: Table<
        ExamAnswerSheetRow,
        InsertOf<ExamAnswerSheetRow>,
        Partial<ExamAnswerSheetRow>
      >;
      exam_answer_sheet_pages: Table<
        ExamAnswerSheetPageRow,
        InsertOf<ExamAnswerSheetPageRow>,
        Partial<ExamAnswerSheetPageRow>
      >;
      exam_question_evaluations: Table<
        ExamQuestionEvaluationRow,
        InsertOf<ExamQuestionEvaluationRow>,
        Partial<ExamQuestionEvaluationRow>
      >;
      exam_question_page_mappings: {
        Row: ExamQuestionPageMappingRow;
        Insert: NullableOptional<Omit<ExamQuestionPageMappingRow, 'id' | 'created_at'>> & { id?: string; created_at?: string };
        Update: Partial<ExamQuestionPageMappingRow>;
        Relationships: [];
      };
      exam_marks_audit: {
        Row: ExamMarksAuditRow;
        Insert: NullableOptional<Omit<ExamMarksAuditRow, 'id' | 'created_at'>> & { id?: string; created_at?: string; metadata?: Record<string, unknown> };
        Update: Partial<ExamMarksAuditRow>;
        Relationships: [];
      };
      exam_evaluation_flag_dismissals: {
        Row: ExamEvaluationFlagDismissalRow;
        Insert: NullableOptional<Omit<ExamEvaluationFlagDismissalRow, "id" | "dismissed_at">> & { id?: string; dismissed_at?: string };
        Update: Partial<ExamEvaluationFlagDismissalRow>;
        Relationships: [];
      };
      exam_recheck_requests: Table<
        ExamRecheckRequestRow,
        InsertOf<ExamRecheckRequestRow>,
        Partial<ExamRecheckRequestRow>
      >;
      study_materials: Table<
        StudyMaterialRow,
        InsertOf<StudyMaterialRow>,
        Partial<StudyMaterialRow>
      >;
      homeworks: Table<
        HomeworkRow,
        InsertOf<HomeworkRow>,
        Partial<HomeworkRow>
      >;
      homework_submissions: Table<
        HomeworkSubmissionRow,
        InsertOf<HomeworkSubmissionRow>,
        Partial<HomeworkSubmissionRow>
      >;
      student_results: Table<
        StudentResultRow,
        InsertOf<StudentResultRow>,
        Partial<StudentResultRow>
      >;
      student_feedback: Table<
        StudentFeedbackRow,
        InsertOf<StudentFeedbackRow>,
        Partial<StudentFeedbackRow>
      >;
      student_assignments: Table<
        StudentAssignmentRow,
        InsertOf<StudentAssignmentRow>,
        Partial<StudentAssignmentRow>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      current_user_school_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
      current_user_is_platform_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_school_member: {
        Args: { target_school_id: string };
        Returns: boolean;
      };
      has_school_role: {
        Args: { target_school_id: string; role_keys: string[] };
        Returns: boolean;
      };
      is_guardian_of_student: {
        Args: { target_student_id: string };
        Returns: boolean;
      };
      is_teacher_assigned_to_student: {
        Args: { target_student_id: string };
        Returns: boolean;
      };
      can_manage_school: {
        Args: { target_school_id: string };
        Returns: boolean;
      };
      can_view_user: {
        Args: { target_user_id: string };
        Returns: boolean;
      };
      teacher_has_timetable_assignment: {
        Args: {
          target_school_id: string;
          target_teacher_id: string;
          target_class_id: string;
          target_section_id: string | null;
          target_subject_id: string;
          target_academic_year_id: string;
        };
        Returns: boolean;
      };
      current_teacher_id: {
        Args: { target_school_id: string };
        Returns: string | null;
      };
      current_teacher_has_assignment: {
        Args: {
          target_school_id: string;
          target_class_id: string;
          target_section_id: string | null;
          target_academic_year_id: string;
        };
        Returns: boolean;
      };
      current_teacher_can_evaluate_schedule: {
        Args: {
          target_school_id: string;
          target_exam_schedule_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      academic_year_status: AcademicYearStatus;
      student_status: StudentStatus;
      teacher_status: TeacherStatus;
      guardian_relationship: GuardianRelationship;
      gender: Gender;
    };
    CompositeTypes: Record<string, never>;
  };
};
