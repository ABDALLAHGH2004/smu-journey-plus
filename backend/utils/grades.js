// utils/grades.js
// Grade and absence calculations used by the server (dashboards, professor pages, notifications).
// The SAME formulas are in the front end (courseService.js), with the same rules from config/rules.js.

const { PASS_GRADE } = require('../config/rules');

// Weighted average of the components that already have a score.
//   components: [{ name, weight }] (from the course)   scores: [{ name, score }] (from the enrollment)
// Example: quizzes 80 (20%) + midterm 70 (30%) -> (80*20 + 70*30) / 50 = 74
// null if nothing is graded yet.
function currentAverage(components, scores) {
  let points = 0;
  let weight = 0;
  components.forEach((component) => {
    const line = scores.find((s) => s.name === component.name);
    if (line && line.score !== null && line.score !== undefined) {
      points += line.score * component.weight;
      weight += component.weight;
    }
  });
  if (weight === 0) return null;
  return Math.round((points / weight) * 10) / 10;
}

// How close an enrollment is to the absence limit (same levels as the front end):
//   'eliminated' limit reached, 'last' 1 more and eliminated, 'caution' half used, 'ok'
function absenceLevel(enrollment) {
  const left = enrollment.maxAbsences - enrollment.absences;
  if (left <= 0) return 'eliminated';
  if (left === 1) return 'last';
  if (enrollment.absences >= enrollment.maxAbsences / 2) return 'caution';
  return 'ok';
}

// true when the student must be warned ("1 more absence" or "eliminated").
function needsAbsenceAlert(enrollment) {
  const level = absenceLevel(enrollment);
  return level === 'last' || level === 'eliminated';
}

// true when the current average is under the pass mark (45).
function isBelowPass(average) {
  return average !== null && average < PASS_GRADE;
}

module.exports = { currentAverage, absenceLevel, needsAbsenceAlert, isBelowPass };
