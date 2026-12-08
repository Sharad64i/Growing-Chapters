export type TeacherStudentScope = {
  classSectionPairs: Array<{ classId: string; sectionId: string | null }>;
};

export function teacherCanAccessStudent(
  scope: TeacherStudentScope,
  student: { class_id: string | null; section_id: string | null },
) {
  if (!student.class_id) return false;
  return scope.classSectionPairs.some((pair) => {
    if (pair.classId !== student.class_id) return false;
    if (!pair.sectionId) return true;
    return pair.sectionId === student.section_id;
  });
}
