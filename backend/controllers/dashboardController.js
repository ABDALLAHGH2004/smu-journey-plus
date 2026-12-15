// controllers/dashboardController.js
// GET /api/dashboard: the numbers of the home page, computed from MongoDB.
// ONE endpoint; the answer depends on the role of the logged-in user.
// (Meetings and room bookings for "Coming up" come from the bookings routes.)

const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const DocumentRequest = require('../models/DocumentRequest');
const AbsenceJustification = require('../models/AbsenceJustification');
const LostItem = require('../models/LostItem');
const User = require('../models/User');
const News = require('../models/News');
const Exam = require('../models/Exam');
const ExamSeat = require('../models/ExamSeat');
const { studentCourses } = require('../utils/courseView');
const { currentAverage, needsAbsenceAlert, isBelowPass } = require('../utils/grades');
const { OPEN_STATUSES } = require('../config/rules');
const seatCounts = require('../utils/seatCounts');
const { hoursUntil, byDateTime } = require('../utils/time');

const latestNews = () => News.find().sort({ date: -1, createdAt: -1 }).limit(3);
const isUpcoming = (exam) => hoursUntil(exam.date, exam.end) > 0;

// ---------- Student ----------
async function studentDashboard(user) {
  const [courses, requests, seats, news] = await Promise.all([
    studentCourses(Enrollment, user._id),
    DocumentRequest.find({ student: user._id, status: { $in: OPEN_STATUSES } }).sort({ createdAt: -1 }),
    ExamSeat.find({ student: user._id }).populate({
      path: 'exam',
      populate: [{ path: 'course', select: 'code name' }, { path: 'room', select: 'name' }],
    }),
    latestNews(),
  ]);

  // Upcoming exams with my seat and the days left, soonest first.
  const now = new Date();
  const exams = seats
    .filter((s) => s.exam && isUpcoming(s.exam))
    .map((s) => ({
      id: s.exam.id,
      courseCode: s.exam.course.code,
      courseName: s.exam.course.name,
      type: s.exam.type,
      date: s.exam.date,
      start: s.exam.start,
      end: s.exam.end,
      room: s.exam.room ? s.exam.room.name : 'Deleted room',
      seat: s.seat,
      daysLeft: Math.ceil((new Date(`${s.exam.date}T${s.exam.start}`) - now) / (1000 * 60 * 60 * 24)),
    }))
    .sort(byDateTime);

  return { courses, requests, exams, news };
}

// ---------- Professor ----------
async function professorDashboard(user) {
  const courses = await Course.find({ professor: user._id }).sort({ code: 1 });
  const courseIds = courses.map((c) => c._id);
  const [enrollments, exams, news] = await Promise.all([
    Enrollment.find({ course: { $in: courseIds } }).populate('student', 'firstName lastName'),
    Exam.find({ course: { $in: courseIds } }).populate('course', 'code name').populate('room', 'name'),
    latestNews(),
  ]);
  const active = enrollments.filter((e) => e.student); // skip deleted accounts

  // Class average per course = average of the students' current averages (graded ones only).
  const classAverages = courses.map((course) => {
    const averages = active
      .filter((e) => e.course.equals(course._id))
      .map((e) => currentAverage(course.components, e.scores))
      .filter((a) => a !== null);
    const value = averages.length ? Math.round((averages.reduce((s, a) => s + a, 0) / averages.length) * 10) / 10 : null;
    return { code: course.code, name: course.name, average: value, graded: averages.length };
  });

  // Students to follow: 1 absence from elimination (or eliminated), or under the pass mark.
  const toFollow = [];
  active.forEach((e) => {
    const course = courses.find((c) => c._id.equals(e.course));
    const average = currentAverage(course.components, e.scores);
    if (needsAbsenceAlert(e) || isBelowPass(average)) {
      toFollow.push({
        id: e.id,
        name: `${e.student.firstName} ${e.student.lastName}`,
        code: course.code,
        reason: needsAbsenceAlert(e) ? `${e.absences}/${e.maxAbsences} absences` : `Average ${average.toFixed(1)}`,
      });
    }
  });

  // Upcoming exams of my courses, with the number of seated students.
  const upcoming = exams.filter((exam) => isUpcoming(exam));
  const counts = await seatCounts(upcoming); // one query for all the exams
  const examList = upcoming.map((exam) => ({
    id: exam.id,
    courseCode: exam.course.code,
    courseName: exam.course.name,
    type: exam.type,
    date: exam.date,
    start: exam.start,
    end: exam.end,
    room: exam.room ? exam.room.name : 'Deleted room',
    studentCount: counts[exam.id] || 0,
  }));

  return {
    classAverages,
    toFollow,
    studentCount: new Set(active.map((e) => e.student.id)).size, // a Set removes duplicates
    exams: examList.sort(byDateTime),
    news,
  };
}

// ---------- Admin ----------
async function adminDashboard() {
  const [students, professors, admins, byStatus, proofsToReview, proofsTotal, foundWaiting, lostCount, news] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'professor' }),
    User.countDocuments({ role: 'admin' }),
    // [{ _id: 'pending', count: 3 }, ...]
    DocumentRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    AbsenceJustification.countDocuments({ status: 'pending' }),
    AbsenceJustification.countDocuments(),
    LostItem.countDocuments({ type: 'found', status: 'open' }),
    LostItem.countDocuments({ type: 'lost' }),
    latestNews(),
  ]);

  // { pending: 3, in_progress: 1, ... } with 0 for the statuses that have no request
  const requestsByStatus = { pending: 0, in_progress: 0, ready: 0, collected: 0, rejected: 0, cancelled: 0 };
  byStatus.forEach((row) => {
    requestsByStatus[row._id] = row.count;
  });
  const openRequests = OPEN_STATUSES.reduce((sum, status) => sum + requestsByStatus[status], 0);

  return {
    students,
    professors,
    totalUsers: students + professors + admins,
    requestsByStatus,
    openRequests,
    proofsToReview,
    proofsTotal,
    foundWaiting,
    lostCount,
    news,
  };
}

// GET /api/dashboard
async function getDashboard(req, res) {
  if (req.user.role === 'student') return res.json(await studentDashboard(req.user));
  if (req.user.role === 'professor') return res.json(await professorDashboard(req.user));
  return res.json(await adminDashboard());
}

// GET /api/dashboard/badges   { requests, absences }: the two small numbers of the menu.
// The menu asks for them on every page change, so this only counts (it does not build a dashboard).
//   student: my open requests, '!' if a course is 1 absence (or less) from elimination
//   admin:   new requests, absence proofs to review
async function getBadges(req, res) {
  if (req.user.role === 'student') {
    const [requests, enrollments] = await Promise.all([
      DocumentRequest.countDocuments({ student: req.user._id, status: { $in: ['pending', 'in_progress'] } }),
      Enrollment.find({ student: req.user._id }, 'absences maxAbsences'),
    ]);
    return res.json({ requests, absences: enrollments.some(needsAbsenceAlert) ? '!' : '' });
  }
  if (req.user.role === 'admin') {
    const [requests, absences] = await Promise.all([
      DocumentRequest.countDocuments({ status: 'pending' }),
      AbsenceJustification.countDocuments({ status: 'pending' }),
    ]);
    return res.json({ requests, absences });
  }
  res.json({ requests: 0, absences: 0 }); // a professor has no badge
}

module.exports = { getDashboard, getBadges };
