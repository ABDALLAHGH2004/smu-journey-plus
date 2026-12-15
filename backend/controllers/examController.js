// controllers/examController.js  (Module 4 – Exams)
// Admin: create, edit and delete exams, and assign the seats.
// Student: my exams with my seat.   Professor: the exams of the courses I teach.

const Exam = require('../models/Exam');
const ExamSeat = require('../models/ExamSeat');
const Course = require('../models/Course');
const Room = require('../models/Room');
const Enrollment = require('../models/Enrollment');
const { notifyMany } = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const seatCounts = require('../utils/seatCounts');
const { formatDay, byDateTime, hoursUntil, upcomingFilter, pastFilter } = require('../utils/time');

const TYPE_LABELS = { midterm: 'midterm', final: 'final', makeup: 'makeup' };

// Load exams with their course (and its professor) and room.
function withDetails(query) {
  return query
    .populate({ path: 'course', select: 'code name professor', populate: { path: 'professor', select: 'firstName lastName' } })
    .populate('room', 'name building capacity');
}

// One exam in the flat shape the pages use:
// { id, courseId, courseCode, courseName, professor, type, date, start, end, room, roomId, capacity }
function examView(exam) {
  return {
    id: exam.id,
    courseId: exam.course.id,
    courseCode: exam.course.code,
    courseName: exam.course.name,
    professor: exam.course.professor ? `${exam.course.professor.firstName} ${exam.course.professor.lastName}` : '',
    type: exam.type,
    date: exam.date,
    start: exam.start,
    end: exam.end,
    // the room of an old exam may have been deleted since
    room: exam.room ? exam.room.name : 'Deleted room',
    roomId: exam.room ? exam.room.id : null,
    capacity: exam.room ? exam.room.capacity : 0,
  };
}

// Find an exam by id (with its course and room) or stop with 404.
async function findExamOr404(id) {
  const exam = await withDetails(Exam.findById(id));
  if (!exam) throw httpError(404, 'This exam no longer exists.');
  return exam;
}

// true if the logged-in professor teaches the course of this exam.
const teaches = (exam, user) => !!exam.course.professor && exam.course.professor.id === user.id;

// A list of exams in the flat shape, each with its number of seated students.
async function examViews(exams) {
  const counts = await seatCounts(exams);
  return exams.map((exam) => ({ ...examView(exam), studentCount: counts[exam.id] || 0 }));
}

// "CS210 final exam, Mon 30 Nov 09:00–11:00, Amphitheater A"
const examText = (e) => `${e.courseCode} ${TYPE_LABELS[e.type]} exam, ${formatDay(e.date)} ${e.start}–${e.end}, ${e.room}`;

// ======================= STUDENT / PROFESSOR =======================

// GET /api/exams/mine   (student) the exams where I have a seat
async function myExams(req, res) {
  const seats = await ExamSeat.find({ student: req.user._id }).populate({
    path: 'exam',
    populate: [
      { path: 'course', select: 'code name professor', populate: { path: 'professor', select: 'firstName lastName' } },
      { path: 'room', select: 'name building capacity' },
    ],
  });
  const exams = seats.filter((s) => s.exam).map((s) => ({ ...examView(s.exam), seat: s.seat }));
  res.json({ exams: exams.sort(byDateTime) });
}

// GET /api/exams/teaching   (professor) exams of my courses, with the number of students
async function teachingExams(req, res) {
  const courses = await Course.find({ professor: req.user._id });
  const exams = await withDetails(Exam.find({ course: { $in: courses.map((c) => c._id) } }));
  res.json({ exams: (await examViews(exams)).sort(byDateTime) });
}

// GET /api/exams/:id   one exam:
//   student   -> only if they have a seat (their seat is sent too)
//   professor -> only for their own courses      admin -> every exam
async function getExam(req, res) {
  const exam = await findExamOr404(req.params.id);
  const view = examView(exam);

  if (req.user.role === 'student') {
    const mySeat = await ExamSeat.findOne({ exam: exam._id, student: req.user._id });
    if (!mySeat) throw httpError(403, 'You have no seat in this exam.');
    return res.json({ exam: { ...view, seat: mySeat.seat } });
  }
  if (req.user.role === 'professor' && !teaches(exam, req.user)) {
    throw httpError(403, 'You can only see the exams of your own courses.');
  }
  res.json({ exam: { ...view, studentCount: await ExamSeat.countDocuments({ exam: exam._id }) } });
}

// ======================= ADMIN =======================

// GET /api/exams?when=upcoming|past&page=1   with the number of seats
//   upcoming (default): soonest first      past: latest first
async function listExams(req, res) {
  const past = req.query.when === 'past';
  const order = past ? -1 : 1;
  const result = await paginate(req, Exam, past ? pastFilter() : upcomingFilter(), (q) =>
    withDetails(q.sort({ date: order, start: order, _id: order }))
  );
  res.json({ ...result, items: await examViews(result.items) });
}

// The rules of a new exam and of an edit:
//   it starts before it ends, it is not in the past, the room is free.
// exceptId: the exam being edited (it can't clash with itself). Returns the room.
async function checkPlan({ date, start, end, roomId }, exceptId = null) {
  if (start >= end) throw httpError(400, 'The exam must start before it ends.');
  if (hoursUntil(date, start) <= 0) throw httpError(400, 'The exam cannot be in the past.');
  const room = await Room.findById(roomId);
  if (!room) throw httpError(400, 'Choose a room.');

  // Two time ranges overlap when one starts before the other ends, and ends after it starts.
  const clash = await Exam.findOne({
    _id: { $ne: exceptId },
    room: room._id,
    date,
    start: { $lt: end },
    end: { $gt: start },
  }).populate('course', 'code');
  if (clash) {
    throw httpError(409, `${room.name} already has the ${clash.course.code} exam from ${clash.start} to ${clash.end}.`);
  }
  return room;
}

// Sends the same kind of message to every student seated in an exam.
// message: a function (seat) => text, because each student has another seat.
function notifySeated(seats, title, message, link) {
  return notifyMany(seats.map((s) => ({ user: s.student, title, message: message(s), link })));
}

// POST /api/exams   body { courseId, type, date, start, end, roomId }
async function createExam(req, res) {
  const { courseId, type, date, start, end } = req.body;
  const course = await Course.findById(courseId);
  if (!course) throw httpError(400, 'Choose a course.');
  const room = await checkPlan(req.body);

  const exam = await Exam.create({ course: course._id, type, date, start, end, room: room._id });
  res.status(201).json({ exam: { ...examView(await findExamOr404(exam._id)), studentCount: 0 } });
}

// PATCH /api/exams/:id   body { type, date, start, end, roomId }, all optional.
// The course can't change: the seats belong to its students. Seated students are told what is new.
async function updateExam(req, res) {
  const exam = await findExamOr404(req.params.id);
  if (hoursUntil(exam.date, exam.start) <= 0) throw httpError(409, 'An exam that has started can no longer be edited.');

  // The plan after the change: what was sent, and the current value for the rest.
  const plan = { ...examView(exam), ...req.body };
  const room = await checkPlan(plan, exam._id);
  const seats = await ExamSeat.find({ exam: exam._id });
  if (seats.length > room.capacity) {
    throw httpError(409, `${room.name} has ${room.capacity} seats, but ${seats.length} students already have one.`);
  }

  exam.set({ type: plan.type, date: plan.date, start: plan.start, end: plan.end, room: room._id });
  await exam.save();

  const view = examView(await findExamOr404(exam._id));
  await notifySeated(seats, 'Exam changed', (s) => `Now: ${examText(view)}. Your seat is still ${s.seat}.`, `/exams/${exam.id}`);
  res.json({ exam: { ...view, studentCount: seats.length } });
}

// DELETE /api/exams/:id   the seats are deleted too, and the seated students are told
// (not for an exam that is already over: it was not cancelled).
async function deleteExam(req, res) {
  const exam = await findExamOr404(req.params.id);
  const view = examView(exam);

  if (hoursUntil(exam.date, exam.end) > 0) {
    const seats = await ExamSeat.find({ exam: exam._id });
    await notifySeated(seats, 'Exam cancelled', () => `The ${examText(view)} was cancelled.`, '/exams');
  }
  await ExamSeat.deleteMany({ exam: exam._id });
  await exam.deleteOne();
  res.json({ message: 'Exam deleted.' });
}

// GET /api/exams/:id/seats   (admin, or the professor of the course)
// the seat list: [{ seat, student: { firstName, lastName, email } }]
async function listSeats(req, res) {
  const exam = await findExamOr404(req.params.id);
  if (req.user.role === 'professor' && !teaches(exam, req.user)) {
    throw httpError(403, 'You can only see the exams of your own courses.');
  }
  const seats = await ExamSeat.find({ exam: exam._id }).sort({ seat: 1 }).populate('student', 'firstName lastName email');
  res.json({ seats: seats.filter((s) => s.student) });
}

// POST /api/exams/:id/seats   creates the whole seat plan
// Gives a seat to EVERY student enrolled in the exam's course: 01, 02, ... in the order of
// their last names. Refused if the room is too small. Running it again redoes the plan
// (e.g. after new students signed up). Each student is notified of their seat.
async function assignSeats(req, res) {
  const exam = await findExamOr404(req.params.id);
  if (hoursUntil(exam.date, exam.start) <= 0) throw httpError(409, 'This exam has already started.');

  const enrollments = await Enrollment.find({ course: exam.course._id }).populate('student', 'firstName lastName');
  const students = enrollments
    .map((e) => e.student)
    .filter(Boolean) // skip deleted accounts
    .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));

  if (students.length === 0) throw httpError(409, 'No student is enrolled in this course yet.');
  if (students.length > exam.room.capacity) {
    throw httpError(409, `${exam.room.name} has ${exam.room.capacity} seats for ${students.length} students. Choose a bigger room.`);
  }

  // Redo the plan from scratch: 1 -> '01', 12 -> '12'
  await ExamSeat.deleteMany({ exam: exam._id });
  const width = Math.max(2, String(students.length).length);
  const seats = await ExamSeat.insertMany(
    students.map((student, i) => ({ exam: exam._id, student: student._id, seat: String(i + 1).padStart(width, '0') }))
  );

  const view = examView(exam);
  await notifySeated(seats, 'Exam seat', (s) => `${examText(view)}: your seat is ${s.seat}.`, `/exams/${exam.id}`);
  res.status(201).json({ assigned: seats.length });
}

module.exports = { myExams, teachingExams, getExam, listExams, createExam, updateExam, deleteExam, listSeats, assignSeats };
