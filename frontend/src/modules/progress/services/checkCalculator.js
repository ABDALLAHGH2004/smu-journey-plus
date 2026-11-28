// checkCalculator.js  (Module 4 – Academic Progress)
// Tiny check script for the final exam calculator and the MedTech rule
// (pass 45 / full credit 50). It checks the cases of the table in calculator.js.
// Run it from the project folder with:
//   node src/modules/progress/services/checkCalculator.js
// It prints PASS or FAIL for each check. It is NOT part of the app (no page imports it).

import { createRequire } from 'module';
import { getRequiredFinalScore, getFinalTotal } from './calculator.js';
import { PASS_GRADE, FULL_CREDIT_GRADE, getLetterGrade, getGradeStatus } from '../../../services/courseService.js';
import { setConfig } from '../../../services/config.js';

// The rules live in ONE file on the server: backend/config/rules.js (sent to the browser by
// GET /api/config). This script reads that same file, so it tests the REAL rule.
// createRequire lets this ES module load the server's CommonJS file (module.exports).
const require = createRequire(import.meta.url);
const rules = require('../../../../../backend/config/rules.js');
setConfig({ passGrade: rules.PASS_GRADE, fullCreditGrade: rules.FULL_CREDIT_GRADE, gradeScale: rules.GRADE_SCALE });

let failures = 0;
let count = 0;

// Prints one line: PASS or FAIL, what we got and what we expected.
function check(label, got, expected) {
  count++;
  const ok = got === expected;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${got}, expected ${expected}`);
}

// Builds a course object from [name, weight, score] lists (the Final is always ungraded).
function course(...components) {
  return { components: components.map(([name, weight, score]) => ({ name, weight, score })) };
}

// ---------- 1. The two constants ----------
console.log('--- MedTech rule ---');
check('PASS_GRADE', PASS_GRADE, 45);
check('FULL_CREDIT_GRADE', FULL_CREDIT_GRADE, 50);

// ---------- 2. Both goals for each course (the table in calculator.js) ----------
// Each case: the course, then the expected [status, needed] for pass (45) and full credit (50).
const CS210 = course(['Quizzes', 20, 78], ['Midterm', 30, 71], ['Project', 10, 85], ['Final', 40, null]);
const MATH348 = course(['Homework', 20, 30], ['Midterm', 35, 22], ['Final', 45, null]);

const cases = [
  { label: '1. MATH348, both possible', course: MATH348, pass: ['possible', 69.6], full: ['possible', 80.7] },
  { label: '2. CS210, passed, not full credit', course: CS210, pass: ['reached', 0], full: ['possible', 11.5] },
  {
    label: '3. CS324, both reached',
    course: course(['Labs', 15, 92], ['Midterm', 25, 84], ['Project', 30, 90], ['Final', 30, null]),
    pass: ['reached', 0],
    full: ['reached', 0],
  },
  {
    label: '4. CS331, both impossible',
    course: course(['Quizzes', 20, 30], ['Midterm', 30, 18], ['Project', 20, 15], ['Final', 30, null]),
    pass: ['impossible', 102],
    full: ['impossible', 118.7],
  },
  {
    label: '5. pass possible, full impossible',
    course: course(['Coursework', 70, 25], ['Final', 30, null]),
    pass: ['possible', 91.7],
    full: ['impossible', 108.4],
  },
  {
    label: '6. exactly 45 earned',
    course: course(['Coursework', 50, 90], ['Final', 50, null]),
    pass: ['reached', 0],
    full: ['possible', 10],
  },
  {
    label: '7. exactly 50 earned',
    course: course(['Coursework', 50, 100], ['Final', 50, null]),
    pass: ['reached', 0],
    full: ['reached', 0],
  },
  {
    label: '8. 50/50 course, exact',
    course: course(['Coursework', 50, 60], ['Final', 50, null]),
    pass: ['possible', 30],
    full: ['possible', 40],
  },
];

console.log('\n--- Score needed on the final ---');
cases.forEach((c) => {
  const pass = getRequiredFinalScore(c.course, PASS_GRADE);
  const full = getRequiredFinalScore(c.course, FULL_CREDIT_GRADE);
  check(`${c.label} | pass (45)`, `${pass.status} ${pass.needed}`, c.pass.join(' '));
  check(`${c.label} | full (50)`, `${full.status} ${full.needed}`, c.full.join(' '));
});

// Other targets still work (Aim higher): CS210 aiming for a B (83).
const aimB = getRequiredFinalScore(CS210, 83);
check('9. CS210, aim for a B (83)', `${aimB.status} ${aimB.needed}`, 'possible 94');

// ---------- 3. "At least X" is really enough (What-if with the answer) ----------
console.log('\n--- What-if with the needed score ---');
check('MATH348 + 69.6 on the final -> total', getFinalTotal(MATH348, 69.6), 45);
check('MATH348 + 69.6 on the final -> outcome', getGradeStatus(getFinalTotal(MATH348, 69.6)), 'passed');
check('MATH348 + 80.7 on the final -> total', getFinalTotal(MATH348, 80.7), 50);
check('MATH348 + 80.7 on the final -> outcome', getGradeStatus(getFinalTotal(MATH348, 80.7)), 'full');
check('MATH348 + 60 on the final -> outcome', getGradeStatus(getFinalTotal(MATH348, 60)), 'fail');

// ---------- 4. Letters and outcomes at the limits ----------
console.log('\n--- Letters and outcomes ---');
const limits = [
  [44.9, 'F', 'fail'],
  [45, 'D-', 'passed'],
  [49.9, 'D-', 'passed'],
  [50, 'D', 'full'],
  [66.9, 'D', 'full'],
  [67, 'D+', 'full'],
  [93, 'A', 'full'],
];
limits.forEach(([score, letter, status]) => {
  check(`${score} -> letter`, getLetterGrade(score), letter);
  check(`${score} -> outcome`, getGradeStatus(score), status);
});

console.log(failures === 0 ? `\nAll ${count} checks pass.` : `\n${failures} of ${count} check(s) failed.`);
