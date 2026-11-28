// controllers/professorCourseController.js  ("My courses" page of a professor)
// The professor sees the students of each course they teach, enters their scores and
// records their absences. A professor can only change the enrollments of THEIR courses.

const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');
const { currentAverage, absenceLevel } = require('../utils/grades');

// GET /api/professor/courses
// [{ id, code, name, credits, maxAbsences, components, students: [{ enrollment... }] }]
async function myCourses(req, res) {
  const courses = await Course.find({ professor: req.user._id }).sort({ code: 1 });
  const enrollments = await Enrollment.find({ course: { $in: courses.map((c) => c._id) } }).populate(
    'student',
    'firstName lastName email'
  );

  const result = courses.map((course) => ({
    ...course.toJSON(),
    students: enrollments
      .filter((e) => e.course.equals(course._id) && e.student) // e.student null = deleted account
      .map((e) => ({ ...e.toJSON(), average: currentAverage(course.components, e.scores) }))
      .sort((a, b) => a.student.lastName.localeCompare(b.student.lastName)),
  }));
  res.json({ courses: result });
}

// Loads an enrollment and checks that the logged-in professor teaches its course.
async function findMyEnrollment(enrollmentId, professorId) {
  const enrollment = await Enrollment.findById(enrollmentId).populate('course');
  if (!enrollment) throw httpError(404, 'Enrollment not found.');
  if (!enrollment.course.professor.equals(professorId)) {
    throw httpError(403, 'You can only grade the students of your own courses.');
  }
  return enrollment;
}

// PUT /api/professor/enrollments/:id/scores   body { scores: [{ name, score }] }
// score: a number from 0 to 100, or null / '' for "not graded yet".
async function saveScores(req, res) {
  const enrollment = await findMyEnrollment(req.params.id, req.user._id);
  const sent = Array.isArray(req.body.scores) ? req.body.scores : [];

  // One line per component of the course, in the course's order.
  const newScores = enrollment.course.components.map((component) => {
    const line = sent.find((s) => s.name === component.name);
    const raw = line ? line.score : null;
    if (raw === null || raw === '' || raw === undefined) return { name: component.name, score: null };
    const score = Number(raw);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw httpError(400, `${component.name}: the score must be between 0 and 100.`);
    }
    return { name: component.name, score: Math.round(score * 10) / 10 }; // 1 decimal
  });

  // Which components changed? (to tell the student)
  const changed = newScores.filter((line, i) => line.score !== (enrollment.scores[i] ? enrollment.scores[i].score : null));
  enrollment.scores = newScores;
  await enrollment.save();

  if (changed.length > 0) {
    await notify(
      enrollment.student,
      'Grades updated',
      `${enrollment.course.code}: new grade for ${changed.map((c) => c.name).join(', ')}.`,
      '/calculator'
    );
  }
  res.json({ enrollment, average: currentAverage(enrollment.course.components, enrollment.scores) });
}

// PATCH /api/professor/enrollments/:id/absences   body { change: 1 | -1 }
// +1 records an absence (the student is notified, with a warning near the limit).
// -1 corrects a mistake (never below 0).
async function changeAbsences(req, res) {
  const change = Number(req.body.change);
  if (change !== 1 && change !== -1) throw httpError(400, 'change must be 1 or -1.');

  const enrollment = await findMyEnrollment(req.params.id, req.user._id);
  if (change === -1 && enrollment.absences === 0) throw httpError(400, 'There is no absence to remove.');
  enrollment.absences += change;
  await enrollment.save();

  if (change === 1) {
    const level = absenceLevel(enrollment);
    const code = enrollment.course.code;
    const count = `${enrollment.absences}/${enrollment.maxAbsences}`;
    let message = `${code}: an absence was recorded (${count}).`;
    if (level === 'last') message = `${code}: absence recorded (${count}). 1 more absence and you will be eliminated.`;
    if (level === 'eliminated') message = `${code}: absence recorded (${count}). You reached the absence limit.`;
    await notify(enrollment.student, level === 'ok' || level === 'caution' ? 'Absence recorded' : 'Absence warning', message, '/absences');
  }
  res.json({ enrollment });
}

module.exports = { myCourses, saveScores, changeAbsences };
