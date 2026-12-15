// server.js
// Entry point of the API. Start with:  npm run dev   (nodemon restarts on every save)
//
// Order matters in Express: a request goes through the middlewares from top to bottom.
//   1. load .env   2. connect MongoDB   3. cors + JSON body   4. routes   5. 404   6. errors

const path = require('path');
// Read backend/.env and put its values in process.env (MONGO_URI, JWT_SECRET, PORT).
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const lostItemRoutes = require('./routes/lostItemRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const professorRoutes = require('./routes/professorRoutes');
const courseRoutes = require('./routes/courseRoutes');
const officeHoursRoutes = require('./routes/officeHoursRoutes');
const roomRoutes = require('./routes/roomRoutes');
const roomReservationRoutes = require('./routes/roomReservationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const configRoutes = require('./routes/configRoutes');
const requestRoutes = require('./routes/requestRoutes');
const justificationRoutes = require('./routes/justificationRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const professorCourseRoutes = require('./routes/professorCourseRoutes');
const examRoutes = require('./routes/examRoutes');
const newsRoutes = require('./routes/newsRoutes');
const programCourseRoutes = require('./routes/programCourseRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { UPLOADS_FOLDER } = require('./utils/files');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
// 5001 and not 5000: on macOS, port 5000 is used by AirPlay Receiver.
const PORT = process.env.PORT || 5001;

// The login tokens can't be signed without a secret: stop with a clear message.
if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET is missing. Copy backend/.env.example to backend/.env');
  process.exit(1);
}

// ---------- Middlewares ----------
// cors(): allow the React app to call the API from another port.
// (In development Vite's proxy already makes it the same origin; this is a safety net.)
app.use(cors());
// express.json(): read JSON request bodies into req.body.
app.use(express.json());

// ---------- Routes ----------
// Quick check that the API is up:  curl http://localhost:5001/api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/lost-items', lostItemRoutes); //               Module 1 – Lost & Found
app.use('/api/users', userRoutes); //                        users (directory + admin)
app.use('/api/admin', adminRoutes); //                       admin dashboard numbers
app.use('/api/professors', professorRoutes); //              Module 2 – professors + free slots
app.use('/api/courses', courseRoutes); //                    program courses (reference data)
app.use('/api/office-hours', officeHoursRoutes); //          Module 2 – office hours
app.use('/api/rooms', roomRoutes); //                        Module 2 – rooms
app.use('/api/room-reservations', roomReservationRoutes); // Module 2 – room reservations
app.use('/api/notifications', notificationRoutes); //        the bell
app.use('/api/config', configRoutes); //                     the rules (public)
app.use('/api/requests', requestRoutes); //                  Module 3 – document requests
app.use('/api/justifications', justificationRoutes); //      Module 3 – absence proofs
app.use('/api/enrollments', enrollmentRoutes); //            Modules 3-4 – my courses, scores, absences
app.use('/api/professor', professorCourseRoutes); //         professor: grades and absences entry
app.use('/api/exams', examRoutes); //                        Module 4 – exams and seats
app.use('/api/news', newsRoutes); //                         campus news
app.use('/api/program-courses', programCourseRoutes); //     the curriculum
app.use('/api/dashboard', dashboardRoutes); //               home page numbers

// Lost & Found photos are public static files: /uploads/<file name>
// (The absence proofs are NOT here: they are in proofs/, read through /api/justifications/:id/proof.)
// nosniff: the browser must trust our file type and never guess "this looks like a web page".
app.use(
  '/uploads',
  express.static(UPLOADS_FOLDER, { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') })
);

// ---------- Errors (always last) ----------
app.use(notFound); // no route matched
app.use(errorHandler); // something threw an error

// ---------- Start ----------
// We connect to MongoDB first, and only then start listening for requests.
async function start() {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`🚀 API running on http://localhost:${PORT}`);
  });
  // Clear message if another program already uses this port.
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already used. Change PORT in backend/.env`);
    } else {
      console.error('❌ Server error:', error.message);
    }
    process.exit(1);
  });
}

start();
