/**
 * Day 1 preview data.
 *
 * This data is intentionally static and is rendered only in the preview
 * dashboard. It is never written to or read from Supabase. The UI labels it
 * clearly so nobody mistakes it for live school data.
 */

export type PreviewTone =
  | "positive"
  | "warning"
  | "critical"
  | "info"
  | "neutral";

export type PreviewTrend = "up" | "down" | "flat";

export type PreviewStat = {
  label: string;
  value: string;
  detail: string;
  delta?: string;
  trend?: PreviewTrend;
  tone?: PreviewTone;
};

export type PreviewActivity = {
  title: string;
  detail: string;
  time: string;
  tone?: PreviewTone;
};

export type PreviewFlag = {
  name: string;
  className: string;
  signal: string;
  detail: string;
  tone: PreviewTone;
};

export type PreviewAnnouncement = {
  title: string;
  body: string;
  audience: string;
  date: string;
};

export type PreviewScheduleItem = {
  time: string;
  title: string;
  detail: string;
  location: string;
  tone?: PreviewTone;
};

export type PreviewAssignment = {
  title: string;
  subject: string;
  due: string;
  status: "due_today" | "upcoming" | "submitted";
};

export type PreviewSubjectProgress = {
  subject: string;
  score: number;
  target: number;
  detail: string;
  tone: PreviewTone;
};

export type PreviewFeedback = {
  author: string;
  role: string;
  date: string;
  quote: string;
};

export type PreviewEvent = {
  title: string;
  date: string;
  detail: string;
  tone?: PreviewTone;
};

export type PreviewMessage = {
  from: string;
  subject: string;
  preview: string;
  time: string;
  unread: boolean;
};

export const previewSchool = {
  name: "Northfield International School",
  shortName: "Northfield",
  academicYear: "2026–27",
  term: "Term 2",
  campus: "Riverside Campus",
  isPreview: true as const,
};

export const administratorPreview = {
  stats: [
    {
      label: "Total students",
      value: "1,188",
      detail: "Across 12 classes and 36 sections",
      delta: "+2.4%",
      trend: "up",
      tone: "positive",
    },
    {
      label: "Attendance today",
      value: "94.2%",
      detail: "All campuses, as of 10:30",
      delta: "−0.6%",
      trend: "down",
      tone: "warning",
    },
    {
      label: "Teaching staff",
      value: "86",
      detail: "4 new teachers joining in January",
      delta: "+2",
      trend: "up",
      tone: "positive",
    },
    {
      label: "Fee collection",
      value: "92.4%",
      detail: "Term 2 collected to date",
      delta: "+4.1%",
      trend: "up",
      tone: "positive",
    },
  ] satisfies PreviewStat[],
  enrolment: [
    { label: "Class 1", value: 96 },
    { label: "Class 2", value: 102 },
    { label: "Class 3", value: 98 },
    { label: "Class 4", value: 105 },
    { label: "Class 5", value: 99 },
    { label: "Class 6", value: 112 },
    { label: "Class 7", value: 108 },
    { label: "Class 8", value: 104 },
    { label: "Class 9", value: 101 },
    { label: "Class 10", value: 96 },
    { label: "Class 11", value: 88 },
    { label: "Class 12", value: 79 },
  ],
  activities: [
    {
      title: "Term 2 report cards published",
      detail: "Grade 6–8 report cards are now visible to families.",
      time: "2 hours ago",
      tone: "positive",
    },
    {
      title: "New admission completed",
      detail: "Zara Khan joined Class 5 · Section A.",
      time: "4 hours ago",
      tone: "info",
    },
    {
      title: "Safeguarding policy acknowledgement",
      detail: "82% of staff have completed the annual acknowledgement.",
      time: "Yesterday",
      tone: "warning",
    },
    {
      title: "Science exhibition proposals open",
      detail: "Students can submit project proposals until 18 December.",
      time: "Yesterday",
      tone: "neutral",
    },
  ] satisfies PreviewActivity[],
  flags: [
    {
      name: "Ishaan Verma",
      className: "Class 9B",
      signal: "Attendance",
      detail: "Dropped 12% over the last three weeks.",
      tone: "warning",
    },
    {
      name: "Aarav Patel",
      className: "Class 7A",
      signal: "Mathematics",
      detail: "Below target in the last two assessments.",
      tone: "warning",
    },
    {
      name: "Sofia Reyes",
      className: "Class 11C",
      signal: "Assignments",
      detail: "Two overdue submissions in English and History.",
      tone: "info",
    },
    {
      name: "Noah Williams",
      className: "Class 6B",
      signal: "Progress",
      detail: "Reading score improved by 14% this term.",
      tone: "positive",
    },
  ] satisfies PreviewFlag[],
  announcements: [
    {
      title: "Winter break begins 22 December",
      body: "School closes after the half-day on 21 December and reopens on 6 January.",
      audience: "All families",
      date: "Today",
    },
    {
      title: "Parent–teacher conferences",
      body: "Bookings open on 5 January for conferences on 14–15 January.",
      audience: "Classes 6–12",
      date: "Yesterday",
    },
    {
      title: "Staff development day",
      body: "There are no classes on 9 January. Staff will be on campus for curriculum planning.",
      audience: "All staff",
      date: "3 days ago",
    },
  ] satisfies PreviewAnnouncement[],
};

export const teacherPreview = {
  stats: [
    {
      label: "Today's classes",
      value: "4",
      detail: "Next: Class 8B Mathematics at 09:05",
      tone: "neutral",
    },
    {
      label: "My students",
      value: "142",
      detail: "Across five sections",
      tone: "neutral",
    },
    {
      label: "To grade",
      value: "28",
      detail: "12 submissions due today",
      tone: "warning",
    },
    {
      label: "Class attendance",
      value: "93.6%",
      detail: "Your classes this week",
      delta: "+1.2%",
      trend: "up",
      tone: "positive",
    },
  ] satisfies PreviewStat[],
  schedule: [
    {
      time: "08:15",
      title: "Tutor time",
      detail: "Class 8B · register and weekly check-in",
      location: "Room 204",
      tone: "neutral",
    },
    {
      time: "09:05",
      title: "Mathematics",
      detail: "Class 8B · quadratic equations",
      location: "Room 204",
      tone: "info",
    },
    {
      time: "10:25",
      title: "Mathematics",
      detail: "Class 9A · trigonometry review",
      location: "Room 118",
      tone: "info",
    },
    {
      time: "12:40",
      title: "Year 10 problem solving",
      detail: "Enrichment group · 12 students",
      location: "Learning Hub",
      tone: "neutral",
    },
    {
      time: "14:10",
      title: "Parent meeting",
      detail: "Maya Sharma · progress check-in",
      location: "Room 204",
      tone: "warning",
    },
  ] satisfies PreviewScheduleItem[],
  grading: [
    {
      title: "Quadratic equations quiz",
      detail: "Class 8B · 24 submissions",
      due: "Due today",
      tone: "critical",
    },
    {
      title: "Trigonometry practice set",
      detail: "Class 9A · 18 submissions",
      due: "Due tomorrow",
      tone: "warning",
    },
    {
      title: "Mock paper 1",
      detail: "Class 10C · 31 submissions",
      due: "Due Friday",
      tone: "neutral",
    },
  ] satisfies { title: string; detail: string; due: string; tone: PreviewTone }[],
  classPulse: [
    { label: "Class 8B", value: 94, detail: "26 students" },
    { label: "Class 9A", value: 91, detail: "28 students" },
    { label: "Class 10C", value: 96, detail: "31 students" },
    { label: "Class 7C", value: 89, detail: "29 students" },
  ],
  notes: [
    {
      name: "Maya Sharma",
      detail: "Strong recovery in algebra. Ready for extension work.",
      tone: "positive",
    },
    {
      name: "Ethan Cole",
      detail: "Needs support with fractions before the next unit.",
      tone: "warning",
    },
    {
      name: "Aisha Bello",
      detail: "Confidence growing in problem-solving. Encourage to present.",
      tone: "info",
    },
  ] satisfies { name: string; detail: string; tone: PreviewTone }[],
};

export const studentPreview = {
  stats: [
    {
      label: "Attendance",
      value: "96%",
      detail: "This term",
      delta: "+2%",
      trend: "up",
      tone: "positive",
    },
    {
      label: "Assignments due",
      value: "3",
      detail: "One is due today",
      tone: "warning",
    },
    {
      label: "Term average",
      value: "84%",
      detail: "Across all subjects",
      delta: "+3",
      trend: "up",
      tone: "positive",
    },
    {
      label: "House points",
      value: "120",
      detail: "Orion house · 2nd place",
      tone: "info",
    },
  ] satisfies PreviewStat[],
  schedule: [
    {
      time: "08:15",
      title: "Tutor time",
      detail: "Class 8B · weekly goals",
      location: "Room 204",
    },
    {
      time: "09:05",
      title: "Mathematics",
      detail: "Quadratic equations",
      location: "Room 204",
      tone: "info",
    },
    {
      time: "10:25",
      title: "English",
      detail: "Macbeth · character analysis",
      location: "Room 112",
    },
    {
      time: "11:45",
      title: "Science",
      detail: "Ecosystems · field notes",
      location: "Lab 3",
    },
    {
      time: "14:10",
      title: "History",
      detail: "Industrial revolution · source work",
      location: "Room 208",
    },
  ] satisfies PreviewScheduleItem[],
  assignments: [
    {
      title: "Quadratic equations practice",
      subject: "Mathematics",
      due: "Today · 17:00",
      status: "due_today",
    },
    {
      title: "Macbeth character essay",
      subject: "English",
      due: "Thursday · 09:00",
      status: "upcoming",
    },
    {
      title: "Ecosystem field notes",
      subject: "Science",
      due: "Monday · 12:00",
      status: "upcoming",
    },
  ] satisfies PreviewAssignment[],
  subjects: [
    {
      subject: "Mathematics",
      score: 88,
      target: 85,
      detail: "Above target",
      tone: "positive",
    },
    {
      subject: "English",
      score: 82,
      target: 85,
      detail: "3 points to target",
      tone: "warning",
    },
    {
      subject: "Science",
      score: 91,
      target: 85,
      detail: "Above target",
      tone: "positive",
    },
    {
      subject: "History",
      score: 76,
      target: 80,
      detail: "4 points to target",
      tone: "warning",
    },
    {
      subject: "French",
      score: 84,
      target: 80,
      detail: "Above target",
      tone: "positive",
    },
  ] satisfies PreviewSubjectProgress[],
  highlight: {
    title: "Reader of the month",
    detail:
      "You read 4 books in November and wrote thoughtful reflections on each one.",
    tag: "Achievement",
  },
};

export const parentPreview = {
  stats: [
    {
      label: "Attendance",
      value: "96%",
      detail: "Maya · this term",
      tone: "positive",
    },
    {
      label: "Assignments",
      value: "18/20",
      detail: "Completed this term",
      tone: "positive",
    },
    {
      label: "Term average",
      value: "84%",
      detail: "Across all subjects",
      delta: "+3",
      trend: "up",
      tone: "positive",
    },
    {
      label: "Messages",
      value: "2",
      detail: "Unread from school",
      tone: "info",
    },
  ] satisfies PreviewStat[],
  child: {
    name: "Maya Sharma",
    className: "Class 8 · Section B",
    tutor: "Daniel Mensah",
    house: "Orion",
    strengths: ["Science", "Reading", "Problem solving"],
    focus: "Building confidence in essay structure",
  },
  attendance: {
    present: 92,
    absent: 2,
    late: 1,
    total: 95,
  },
  feedback: [
    {
      author: "Daniel Mensah",
      role: "Mathematics Teacher",
      date: "2 days ago",
      quote:
        "Maya has shown real confidence in algebra this term. She is asking sharper questions and supporting her group during problem-solving tasks.",
    },
    {
      author: "Hannah Lee",
      role: "English Teacher",
      date: "Last week",
      quote:
        "Her reading responses are thoughtful and precise. The next step is to organise essay paragraphs around a clear central argument.",
    },
  ] satisfies PreviewFeedback[],
  events: [
    {
      title: "Parent–teacher conference",
      date: "14 Jan · 16:30",
      detail: "Book a 15-minute slot with Daniel Mensah.",
      tone: "info",
    },
    {
      title: "Science exhibition",
      date: "18 Dec · 10:00",
      detail: "Maya is presenting with her ecosystem project group.",
      tone: "positive",
    },
    {
      title: "Winter break",
      date: "22 Dec – 5 Jan",
      detail: "School reopens on 6 January.",
      tone: "neutral",
    },
  ] satisfies PreviewEvent[],
  messages: [
    {
      from: "School Office",
      subject: "Parent–teacher conference bookings",
      preview: "Bookings are now open for the January conferences...",
      time: "09:12",
      unread: true,
    },
    {
      from: "Daniel Mensah",
      subject: "Maya · mathematics progress",
      preview: "I wanted to share a quick update before our meeting...",
      time: "Yesterday",
      unread: true,
    },
  ] satisfies PreviewMessage[],
};
