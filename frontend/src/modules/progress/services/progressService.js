// progressService.js  (Module 4 – Academic Progress)
// All the data of the module goes through here. Pages never use localStorage directly.
// Every data function is async (returns a Promise) like a real API.
//
// Collections:
//   courses          - shared, from courseService (this semester's courses with their grade components)
//   exams            - { id, courseCode, type: 'midterm' | 'final' | 'makeup', date, start, end, room,
//                        seats: { studentId: seat } }
//   programCourses   - { code, name, credits }: every required course of the degree
//   completedCourses - { studentId, code, semester, grade }: courses passed in past semesters

import { readCollection, fakeDelay } from '../../../services/storage';
import {
  getCoursesByStudent,
  getCurrentAverage,
  getLetterGrade,
  getGradeStatus,
  PASS_GRADE,
  FULL_CREDIT_GRADE,
} from '../../../services/courseService';
import { getRequiredFinalScore, getFinalTotal } from './calculator';
import { toDateTime, getSemesterOf, nextSemester, semesterLabel } from '../utils/dates';

// The pure calculator functions are re-exported, so pages only import from this file.
export { getRequiredFinalScore, getFinalTotal };

// ======================= A) Final exam calculator =======================

// The TWO goals of the MedTech rule for one course:
//   pass: score needed on the final to reach PASS_GRADE (45)
//   full: score needed on the final to reach FULL_CREDIT_GRADE (50)
// Each one has its own status: 'possible' | 'reached' | 'impossible'.
// The calculator, the overview cards AND the dashboard's "most at risk" line all use this,
// so they can never disagree.
export function getFinalGoals(course) {
  return {
    pass: getRequiredFinalScore(course, PASS_GRADE),
    full: getRequiredFinalScore(course, FULL_CREDIT_GRADE),
  };
}

// Color of a course in the calculator, from getFinalGoals():
//   'danger'  = can't pass any more
//   'warning' = needs 70 or more on the final to pass
//   'accent'  = passing is possible, or passed but no full credit yet
//   'success' = full credit already reached
export function riskVariant(goals) {
  if (goals.pass.status === 'impossible') return 'danger';
  if (goals.full.status === 'reached') return 'success';
  if (goals.pass.status === 'possible' && goals.pass.needed >= 70) return 'warning';
  return 'accent';
}

// Sort from MOST at risk to least: highest score needed to pass first, and if two
// courses are equal (e.g. both already passed), highest score needed for full credit.
// ('impossible' has needed > 100, so it comes first; 'reached' has needed = 0, so last.)
export function byRisk(a, b) {
  return b.goals.pass.needed - a.goals.pass.needed || b.goals.full.needed - a.goals.full.needed;
}

// The student's courses, each with:
//   average: current average of the graded components (getCurrentAverage)
//   goals:   { pass, full } from getFinalGoals()
// Sorted from the most at risk (byRisk).
export async function getCalculatorData(studentId) {
  const courses = await getCoursesByStudent(studentId);
  return courses
    .map((course) => ({ ...course, average: getCurrentAverage(course), goals: getFinalGoals(course) }))
    .sort(byRisk);
}

// The course where the student is the most at risk (null if no course).
export async function getMostAtRiskCourse(studentId) {
  const courses = await getCalculatorData(studentId);
  return courses[0] || null;
}

// "Aim higher": for every letter grade except F, the score needed on the final.
// [{ letter: 'A', min: 93, result: { status, needed, ... } }, ...]
// Not async: it only does math on a course we already have.
export function getAimHigherTable(course, gradeScale) {
  return gradeScale
    .filter((line) => line.min > 0) // skip F (min 0): nobody aims for an F
    .map((line) => ({ ...line, result: getRequiredFinalScore(course, line.min) }));
}

// "What if I get finalScore on the final?" -> { total, letter, status }
//   status: 'fail' | 'passed' (no full credit) | 'full' (see getGradeStatus in courseService)
export function getWhatIf(course, finalScore) {
  const total = getFinalTotal(course, finalScore);
  return { total, letter: getLetterGrade(total), status: getGradeStatus(total) };
}

// =========================== B) Degree progress ===========================

// Everything the Degree progress page needs, for one student.
// user: the logged-in student (has creditsCompleted, creditsRequired and year).
export async function getDegreeProgress(user) {
  const currentCourses = await getCoursesByStudent(user.id);
  const program = readCollection('programCourses');
  const completedRecords = readCollection('completedCourses').filter((c) => c.studentId === user.id);

  // code -> { code, name, credits } of the program (to find names and credits).
  const findInProgram = (code) => program.find((p) => p.code === code) || { code, name: code, credits: 0 };

  // Completed courses with their name, credits and letter grade.
  const completed = completedRecords.map((record) => ({
    ...findInProgram(record.code),
    semester: record.semester,
    grade: record.grade,
    letter: getLetterGrade(record.grade),
    status: getGradeStatus(record.grade), // 'fail' | 'passed' | 'full'
  }));

  // This semester's courses with their current average (null if nothing is graded yet).
  const current = currentCourses.map((course) => {
    const average = getCurrentAverage(course);
    return {
      code: course.code,
      name: course.name,
      credits: course.credits,
      average,
      letter: average === null ? '—' : getLetterGrade(average),
      status: average === null ? null : getGradeStatus(average), // so far, not final
    };
  });

  // Remaining = required courses that are neither completed nor in progress.
  const doneOrInProgress = [...completed, ...current].map((c) => c.code);
  const remaining = program.filter((p) => !doneOrInProgress.includes(p.code));

  // ---------- Credits ----------
  const creditsCompleted = user.creditsCompleted;
  const creditsRequired = user.creditsRequired;
  const creditsInProgress = current.reduce((sum, c) => sum + c.credits, 0);
  // Credits still to do AFTER this semester (never below 0).
  const creditsRemaining = Math.max(0, creditsRequired - creditsCompleted - creditsInProgress);

  // ---------- Estimated graduation ----------
  // 1. How many semesters are done: the different semesters in the completed list
  //    (a Set removes duplicates). If the list is empty, use the year: year 3 = 4 semesters done.
  const semestersDone = new Set(completed.map((c) => c.semester)).size || (user.year - 1) * 2;
  // 2. Average credits per semester so far: 96 credits / 4 semesters = 24
  //    No credits yet (e.g. a new account): use the normal pace of 30 credits per semester.
  //    Without this, 0 credits / 2 semesters = 0, and step 3 would divide by 0 (Infinity
  //    semesters left), which made the loop in step 4 run forever and froze the page.
  const averagePerSemester = creditsCompleted > 0 && semestersDone > 0 ? creditsCompleted / semestersDone : 30;
  // 3. Semesters still needed AFTER this one: 54 credits / 24 per semester = 2.25 -> 3 (rounded up)
  const semestersLeft = Math.ceil(creditsRemaining / averagePerSemester);
  // 4. Start from this semester and move forward semestersLeft times.
  const currentSemester = getSemesterOf(new Date());
  let graduation = currentSemester;
  for (let i = 0; i < semestersLeft; i++) {
    graduation = nextSemester(graduation);
  }

  return {
    completed,
    current,
    remaining,
    creditsCompleted,
    creditsInProgress,
    creditsRequired,
    creditsRemaining,
    creditsLeft: Math.max(0, creditsRequired - creditsCompleted), // in progress + remaining
    percentDone: Math.round((creditsCompleted / creditsRequired) * 100),
    estimate: {
      semestersDone,
      averagePerSemester: Math.round(averagePerSemester * 10) / 10,
      semestersLeft,
      currentSemester: semesterLabel(currentSemester),
      graduation: semesterLabel(graduation),
    },
  };
}

// ================================ C) Exams ================================

// Start and end of an exam as Date objects.
export function examStart(exam) {
  return toDateTime(exam.date, exam.start);
}

export function examEnd(exam) {
  return toDateTime(exam.date, exam.end);
}

// An exam that hasn't ended yet. Not async: it only looks at the clock.
export function isUpcomingExam(exam) {
  return examEnd(exam) > new Date();
}

// Soonest first.
function byStart(a, b) {
  return examStart(a) - examStart(b);
}

// The student's exams (soonest first), with their seat and the course name and professor.
export async function getStudentExams(studentId) {
  const courses = await getCoursesByStudent(studentId);
  return readCollection('exams')
    .filter((exam) => exam.seats[studentId] !== undefined) // only exams where the student has a seat
    .map((exam) => {
      const course = courses.find((c) => c.code === exam.courseCode);
      return {
        ...exam,
        seat: exam.seats[studentId],
        courseName: course ? course.name : exam.courseCode,
        professor: course ? course.professor : '',
      };
    })
    .sort(byStart);
}

// The student's next exam that hasn't ended (null if none).
export async function getNextExam(studentId) {
  const exams = await getStudentExams(studentId);
  return exams.find(isUpcomingExam) || null;
}

// The student's upcoming exams with the number of days left (soonest first).
export async function getUpcomingExams(studentId) {
  const exams = await getStudentExams(studentId);
  const now = new Date();
  return exams
    .filter(isUpcomingExam)
    .map((exam) => ({ ...exam, daysLeft: Math.ceil((examStart(exam) - now) / (1000 * 60 * 60 * 24)) }));
}

// Exams of the courses a professor teaches (soonest first), with the number of students.
export async function getProfessorExams(professorId) {
  await fakeDelay();
  // The courses collection has one record per student, so the same course appears
  // several times: we keep each code once, with its name.
  const taught = readCollection('courses').filter((c) => c.professorId === professorId);
  const courseNames = {};
  taught.forEach((c) => {
    courseNames[c.code] = c.name;
  });

  return readCollection('exams')
    .filter((exam) => courseNames[exam.courseCode] !== undefined)
    .map((exam) => ({
      ...exam,
      courseName: courseNames[exam.courseCode],
      studentCount: Object.keys(exam.seats).length,
    }))
    .sort(byStart);
}
