// utils/courseView.js
// Turns one Enrollment (with its course and professor populated) into the flat "course"
// object the pages use. Used by GET /api/enrollments/me and by the student dashboard.
//   { id (the enrollment), courseId, code, name, credits, professor, professorId,
//     absences, maxAbsences, average,
//     components: [{ name, weight, score }] }   <- weight from the course, score from the enrollment

const { currentAverage } = require('./grades');

function courseView(enrollment) {
  const course = enrollment.course;
  const professor = course.professor;
  return {
    id: enrollment.id,
    courseId: course.id,
    code: course.code,
    name: course.name,
    credits: course.credits,
    professor: professor ? `${professor.firstName} ${professor.lastName}` : '',
    professorId: professor ? professor.id : null,
    absences: enrollment.absences,
    maxAbsences: enrollment.maxAbsences,
    average: currentAverage(course.components, enrollment.scores),
    components: course.components.map((component) => {
      const line = enrollment.scores.find((s) => s.name === component.name);
      return { name: component.name, weight: component.weight, score: line ? line.score : null };
    }),
  };
}

// Enrollments of a student, populated and sorted by course code, as flat courses.
async function studentCourses(Enrollment, studentId) {
  const enrollments = await Enrollment.find({ student: studentId }).populate({
    path: 'course',
    populate: { path: 'professor', select: 'firstName lastName' },
  });
  return enrollments
    .filter((e) => e.course)
    .map(courseView)
    .sort((a, b) => a.code.localeCompare(b.code));
}

module.exports = { courseView, studentCourses };
