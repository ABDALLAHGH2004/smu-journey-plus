// seed/seed.js
// Run with:  npm run seed
//
// Fills MongoDB with REFERENCE data only: what a university already has before the app
// is used (staff accounts, rooms, this semester's courses, the curriculum). No students, no lost items, no bookings,
// no requests: those are created live in the app by real users.
//
// Safe to run again:
//   staff and rooms    are only CREATED when missing. They are edited in the app (a profile, an
//                      office, a room's capacity...): the seed must not undo those changes.
//   courses, curriculum have no page in the app: found by their code and updated.
// Nothing else in the database (e.g. students) is touched.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Room = require('../models/Room');
const Course = require('../models/Course');
const ProgramCourse = require('../models/ProgramCourse');

// Starting passwords of the staff accounts: in backend/.env, never in the code (the code is on GitHub).
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const PROFESSOR_PASSWORD = process.env.SEED_PROFESSOR_PASSWORD;
if (!ADMIN_PASSWORD || !PROFESSOR_PASSWORD) {
  console.error('❌ SEED_ADMIN_PASSWORD or SEED_PROFESSOR_PASSWORD is missing. See backend/.env.example');
  process.exit(1);
}

// ---------- Staff accounts ----------
const admin = {
  firstName: 'Admin',
  lastName: 'MedTech',
  email: 'admin@medtech.tn',
  role: 'admin',
};

const professors = [
  {
    firstName: 'Dr. Sami',
    lastName: 'Ben Ali',
    email: 'sami.benali@medtech.tn',
    role: 'professor',
    department: 'Computer Science',
    office: 'D-215',
  },
  {
    firstName: 'Dr. Leila',
    lastName: 'Mansour',
    email: 'leila.mansour@medtech.tn',
    role: 'professor',
    department: 'Computer Science',
    office: 'C-104',
  },
  {
    firstName: 'Dr. Karim',
    lastName: 'Haddad',
    email: 'karim.haddad@medtech.tn',
    role: 'professor',
    department: 'Management & Social Sciences',
    office: 'B-012',
  },
];

// ---------- Rooms ----------
const rooms = [
  { name: 'Lab 1', type: 'lab', capacity: 30, building: 'Building A', equipment: ['30 PCs', 'Projector'] },
  { name: 'Lab 2', type: 'lab', capacity: 24, building: 'Building A', equipment: ['24 PCs', 'Projector', 'Whiteboard'] },
  { name: 'Club Room 1', type: 'club', capacity: 15, building: 'Student Center', equipment: ['TV screen', 'Whiteboard'] },
  { name: 'Club Room 2', type: 'club', capacity: 12, building: 'Student Center', equipment: ['Whiteboard'] },
  { name: 'Amphitheater A', type: 'amphitheater', capacity: 200, building: 'Main Building', equipment: ['Projector', 'Microphones', 'Sound system'] },
  { name: 'Amphitheater B', type: 'amphitheater', capacity: 120, building: 'Main Building', equipment: ['Projector', 'Microphone'] },
];

// ---------- Courses ----------
// professorEmail is replaced by the professor's MongoDB id below.
const courses = [
  {
    code: 'CS210',
    name: 'System Programming',
    credits: 6,
    professorEmail: 'sami.benali@medtech.tn',
    maxAbsences: 4,
    components: [
      { name: 'Quizzes', weight: 20 },
      { name: 'Midterm', weight: 30 },
      { name: 'Project', weight: 10 },
      { name: 'Final', weight: 40 },
    ],
  },
  {
    code: 'CS324',
    name: 'Web Software Development',
    credits: 6,
    professorEmail: 'sami.benali@medtech.tn',
    maxAbsences: 4,
    components: [
      { name: 'Labs', weight: 15 },
      { name: 'Midterm', weight: 25 },
      { name: 'Project', weight: 30 },
      { name: 'Final', weight: 30 },
    ],
  },
  {
    code: 'CS331',
    name: 'Database Management Systems',
    credits: 6,
    professorEmail: 'leila.mansour@medtech.tn',
    maxAbsences: 4,
    components: [
      { name: 'Quizzes', weight: 20 },
      { name: 'Midterm', weight: 30 },
      { name: 'Project', weight: 20 },
      { name: 'Final', weight: 30 },
    ],
  },
  {
    code: 'GOV101',
    name: 'Governance and Citizenship',
    credits: 3,
    professorEmail: 'karim.haddad@medtech.tn',
    maxAbsences: 3,
    components: [
      { name: 'Participation', weight: 20 },
      { name: 'Essay', weight: 30 },
      { name: 'Final', weight: 50 },
    ],
  },
  {
    code: 'MATH348',
    name: 'Graph Theory and Application',
    credits: 6,
    professorEmail: 'leila.mansour@medtech.tn',
    maxAbsences: 4,
    components: [
      { name: 'Homework', weight: 20 },
      { name: 'Midterm', weight: 35 },
      { name: 'Final', weight: 45 },
    ],
  },
  {
    code: 'MGMT101',
    name: 'Introduction to Management',
    credits: 3,
    professorEmail: 'karim.haddad@medtech.tn',
    maxAbsences: 3,
    components: [
      { name: 'Quizzes', weight: 20 },
      { name: 'Case study', weight: 30 },
      { name: 'Final', weight: 50 },
    ],
  },
];

// ---------- Curriculum: every required course of the degree (180 credits) ----------
// [code, name, credits, year]. The 6 courses of this semester (year 3) are part of it.
const programCourses = [
  ['MATH101', 'Calculus I', 6, 1],
  ['CS101', 'Introduction to Programming', 6, 1],
  ['PHYS101', 'Physics I', 6, 1],
  ['ENG101', 'English I', 3, 1],
  ['MATH111', 'Discrete Mathematics', 6, 1],
  ['MATH102', 'Calculus II', 6, 1],
  ['CS102', 'Object-Oriented Programming', 6, 1],
  ['PHYS102', 'Physics II', 6, 1],
  ['ENG102', 'English II', 3, 1],
  ['CS110', 'Digital Logic', 3, 1],
  ['CS201', 'Data Structures', 6, 2],
  ['MATH201', 'Linear Algebra', 6, 2],
  ['EE201', 'Electric Circuits', 6, 2],
  ['COM201', 'Communication Skills', 3, 2],
  ['CS202', 'Algorithms', 6, 2],
  ['CS220', 'Computer Architecture', 6, 2],
  ['MATH220', 'Probability and Statistics', 6, 2],
  ['CS230', 'Operating Systems', 6, 2],
  ['CS240', 'Software Engineering', 6, 2],
  ['CS210', 'System Programming', 6, 3],
  ['CS324', 'Web Software Development', 6, 3],
  ['CS331', 'Database Management Systems', 6, 3],
  ['GOV101', 'Governance and Citizenship', 3, 3],
  ['MATH348', 'Graph Theory and Application', 6, 3],
  ['MGMT101', 'Introduction to Management', 3, 3],
  ['CS340', 'Computer Networks', 6, 4],
  ['CS350', 'Artificial Intelligence', 6, 4],
  ['ENT301', 'Entrepreneurship', 3, 4],
  ['ETH301', 'Engineering Ethics', 3, 4],
  ['CS410', 'Cloud Computing', 6, 4],
  ['CS420', 'Cybersecurity', 6, 5],
  ['INT400', 'Engineering Internship', 6, 5],
  ['CS490', 'Capstone Project I', 6, 5],
  ['CS491', 'Capstone Project II', 6, 5],
];

// Creates the document only if "filter" finds nothing. Returns the existing or the new one.
async function createIfMissing(Model, filter, data) {
  return (await Model.findOne(filter)) || Model.create(data);
}

// Updates the document if it exists, creates it otherwise.
async function upsert(Model, filter, data) {
  const existing = await Model.findOne(filter);
  if (!existing) return Model.create(data);
  existing.set(data);
  return existing.save(); // save() runs the schema validators
}

async function seed() {
  await connectDB();

  // 1. Staff accounts (passwords hashed with bcrypt, like in signup)
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const professorHash = await bcrypt.hash(PROFESSOR_PASSWORD, 10);

  await createIfMissing(User, { email: admin.email }, { ...admin, passwordHash: adminHash });

  const professorIdByEmail = {}; // email -> MongoDB id, used for the courses
  for (const professor of professors) {
    const saved = await createIfMissing(
      User,
      { email: professor.email },
      { ...professor, passwordHash: professorHash }
    );
    professorIdByEmail[professor.email] = saved._id;
  }
  console.log(`👤 Staff: 1 admin + ${professors.length} professors`);

  // 2. Rooms
  //    Only for an empty list: a room the admin deleted or renamed must not come back.
  if ((await Room.countDocuments()) === 0) await Room.insertMany(rooms);
  console.log(`🏫 Rooms: ${await Room.countDocuments()}`);

  // 3. Courses (each linked to its professor's id)
  for (const course of courses) {
    const { professorEmail, ...courseData } = course; // take professorEmail out
    courseData.professor = professorIdByEmail[professorEmail];
    await upsert(Course, { code: course.code }, courseData);
  }
  console.log(`📚 Courses: ${courses.length}`);

  // 4. Curriculum
  for (const [code, name, credits, year] of programCourses) {
    await upsert(ProgramCourse, { code }, { code, name, credits, year });
  }
  const total = programCourses.reduce((sum, c) => sum + c[2], 0);
  console.log(`🎓 Curriculum: ${programCourses.length} courses, ${total} credits`);

  // 5. Print the logins (not the passwords: a terminal is often shared on a screen)
  console.log('\n🔑 Logins. First password: see backend/.env (change it on the Profile page)');
  console.log(`   admin      ${admin.email}   SEED_ADMIN_PASSWORD`);
  for (const professor of professors) {
    console.log(`   professor  ${professor.email}   SEED_PROFESSOR_PASSWORD`);
  }
  console.log('   students   sign up on /signup with their @medtech.tn email\n');
}

// Run, then always close the connection so the script ends.
seed()
  .catch((error) => {
    console.error('❌ Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
