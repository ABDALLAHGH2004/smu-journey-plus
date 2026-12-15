// progressService.js  (Module 4 – Academic Progress)
// All the data of the module, through the API:
//   GET /api/enrollments/me    my courses with their components, scores and absences
//   GET /api/program-courses   the curriculum (every required course of the degree)
//   GET /api/exams/...         exams and seats
// The calculator MATH stays in calculator.js (pure functions, tested by checkCalculator.js);
// this file feeds it with the scores from the server.

import { api, toQuery } from '../../../services/api';
import {
  getMyCourses,
  getCurrentAverage,
  getLetterGrade,
  getGradeStatus,
  isFullyGraded,
  PASS_GRADE,
  FULL_CREDIT_GRADE,
} from '../../../services/courseService';
import { getRequiredFinalScore, getFinalTotal } from './calculator';
import { toDateTime, getSemesterOf, nextSemester, semesterLabel } from '../../../utils/dates';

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
//   graded:  false while no component has a score yet. The calculator counts a missing
//            score as 0 (worst case), so for a course with NO grade at all it would say
//            "can't pass": instead the page shows "No grade yet" for those courses.
// Sorted from the most at risk (byRisk); courses with no grade yet come last.
export async function getCalculatorData() {
  const courses = await getMyCourses();
  const withGoals = courses.map((course) => {
    const average = getCurrentAverage(course);
    return { ...course, average, graded: average !== null, goals: getFinalGoals(course) };
  });
  const graded = withGoals.filter((c) => c.graded).sort(byRisk);
  const notGraded = withGoals.filter((c) => !c.graded);
  return [...graded, ...notGraded];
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

const NORMAL_PACE = 30; // credits per semester of a full-time student (60 per year)

// Everything the Degree progress page needs, for the logged-in student.
// user: the logged-in student (has creditsCompleted, creditsRequired and year).
// loadedCourses: (optional) the student's courses, when the page already has them (the dashboard
//   does): they are not asked to the server a second time.
//
// Real data only:
//   - completed: this semester's courses whose EVERY component is graded (final grade known)
//   - current:   this semester's courses still being graded
//   - remaining: the curriculum courses that are neither of those
//   - credits:   user.creditsCompleted (credits validated before, 0 for a new account)
//                + the credits of the completed courses passed WITH FULL CREDIT (>= 50)
export async function getDegreeProgress(user, loadedCourses = null) {
  const [myCourses, { courses: program }] = await Promise.all([
    loadedCourses || getMyCourses(),
    api.get('/program-courses'),
  ]);
  const thisSemester = semesterLabel(getSemesterOf(new Date()));

  // Completed courses with their final grade and outcome.
  const completed = myCourses.filter(isFullyGraded).map((course) => {
    const grade = getCurrentAverage(course); // every component is graded: this IS the final grade
    return {
      code: course.code,
      name: course.name,
      credits: course.credits,
      semester: thisSemester,
      grade,
      letter: getLetterGrade(grade),
      status: getGradeStatus(grade), // 'fail' | 'passed' | 'full'
    };
  });

  // This semester's courses still in progress, with their current average (null if nothing graded).
  const current = myCourses
    .filter((course) => !isFullyGraded(course))
    .map((course) => {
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

  // Remaining = curriculum courses that are neither completed nor in progress.
  const doneOrInProgress = [...completed, ...current].map((c) => c.code);
  const remaining = program.filter((p) => !doneOrInProgress.includes(p.code));

  // ---------- Credits ----------
  const creditsFromCompleted = completed.filter((c) => c.status === 'full').reduce((sum, c) => sum + c.credits, 0);
  const creditsCompleted = (user.creditsCompleted || 0) + creditsFromCompleted;
  const creditsRequired = user.creditsRequired || program.reduce((sum, c) => sum + c.credits, 0);
  const creditsInProgress = current.reduce((sum, c) => sum + c.credits, 0);
  // Credits still to do AFTER this semester (never below 0).
  const creditsRemaining = Math.max(0, creditsRequired - creditsCompleted - creditsInProgress);

  // ---------- Estimated graduation ----------
  // 1. How many semesters are done, from the year of study: year 3 = 4 semesters done.
  const semestersDone = (user.year - 1) * 2;
  // 2. Average credits per semester so far: 96 credits / 4 semesters = 24
  //    Below half the normal pace, this average means nothing: it is a new account whose earlier
  //    credits are not in the app. (4 credits / 6 semesters = 0.7 per semester gave "Fall 2077",
  //    and 0 credits would divide by 0 in step 3.) Then we use the normal pace instead.
  const ownPace = semestersDone > 0 ? creditsCompleted / semestersDone : 0;
  const usesNormalPace = ownPace < NORMAL_PACE / 2;
  const averagePerSemester = usesNormalPace ? NORMAL_PACE : ownPace;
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
      usesNormalPace, // true = the page says "at the normal pace" instead of "at your average"
      semestersLeft,
      currentSemester: semesterLabel(currentSemester),
      graduation: semesterLabel(graduation),
    },
  };
}

// ================================ C) Exams ================================
// An exam (from the API) looks like:
//   { id, courseId, courseCode, courseName, professor, type: 'midterm' | 'final' | 'makeup',
//     date, start, end, room, roomId, capacity, seat (student) or studentCount (professor/admin) }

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

// One exam, for its own page (/exams/:id). A student also gets their seat; the professor of
// the course and the admin get the number of seated students.
export async function getExam(id) {
  const { exam } = await api.get(`/exams/${id}`);
  return exam;
}

// ---------- Student ----------

// My exams (soonest first), with my seat. Only exams where the admin gave me a seat.
export async function getStudentExams() {
  const { exams } = await api.get('/exams/mine');
  return exams;
}

// My upcoming exams with the number of days left (soonest first).
export async function getUpcomingExams() {
  const exams = await getStudentExams();
  const now = new Date();
  return exams
    .filter(isUpcomingExam)
    .map((exam) => ({ ...exam, daysLeft: Math.ceil((examStart(exam) - now) / (1000 * 60 * 60 * 24)) }));
}

// ---------- Professor ----------

// Exams of the courses I teach (soonest first), with the number of seated students.
export async function getProfessorExams() {
  const { exams } = await api.get('/exams/teaching');
  return exams;
}

// ---------- Admin ----------

// filters: { when: 'upcoming' | 'past', page } -> { items, page, pages, total }
export async function getAllExams(filters) {
  return api.get(`/exams${toQuery(filters)}`);
}

// data: { courseId, type, date, start, end, roomId }. The server refuses a room clash.
export async function createExam(data) {
  const { exam } = await api.post('/exams', data);
  return exam;
}

// changes: { type, date, start, end, roomId }. The seated students are notified.
export async function updateExam(examId, changes) {
  const { exam } = await api.patch(`/exams/${examId}`, changes);
  return exam;
}

// The seats are deleted too, and the seated students are notified.
export async function deleteExam(examId) {
  await api.del(`/exams/${examId}`);
}

// [{ seat: '01', student: { firstName, lastName, email } }]
export async function getExamSeats(examId) {
  const { seats } = await api.get(`/exams/${examId}/seats`);
  return seats;
}

// Every enrolled student gets a seat (refused if the room is too small). -> number assigned
export async function assignSeats(examId) {
  const { assigned } = await api.post(`/exams/${examId}/seats`);
  return assigned;
}
