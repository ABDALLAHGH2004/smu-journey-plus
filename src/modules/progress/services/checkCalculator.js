// checkCalculator.js  (Module 4 – Academic Progress)
// Tiny check script for the final exam calculator (the 5 cases of the table in calculator.js).
// Run it from the project folder with:
//   node src/modules/progress/services/checkCalculator.js
// It prints PASS or FAIL for each case. It is NOT part of the app (no page imports it).

import { getRequiredFinalScore } from './calculator.js';

// Builds a course object from [name, weight, score] lists (the Final is always ungraded).
function course(...components) {
  return { components: components.map(([name, weight, score]) => ({ name, weight, score })) };
}

const CS210 = course(['Quizzes', 20, 78], ['Midterm', 30, 71], ['Project', 10, 85], ['Final', 40, null]);

const cases = [
  { label: '1. CS210, pass (60)', course: CS210, target: 60, status: 'possible', needed: 36.5 },
  {
    label: '2. CS324, already reached',
    course: course(['Labs', 15, 92], ['Midterm', 25, 84], ['Project', 30, 90], ['Final', 30, null]),
    target: 60,
    status: 'reached',
    needed: 0,
  },
  {
    label: '3. MATH348, impossible',
    course: course(['Homework', 20, 30], ['Midterm', 35, 22], ['Final', 45, null]),
    target: 60,
    status: 'impossible',
    needed: 102.9,
  },
  {
    label: '4. 50/50 course, exact',
    course: course(['Coursework', 50, 60], ['Final', 50, null]),
    target: 60,
    status: 'possible',
    needed: 60,
  },
  { label: '5. CS210, aim for a B (83)', course: CS210, target: 83, status: 'possible', needed: 94 },
];

let failures = 0;

cases.forEach((c) => {
  const result = getRequiredFinalScore(c.course, c.target);
  const ok = result.status === c.status && result.needed === c.needed;
  if (!ok) failures++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${c.label}: got ${result.status} ${result.needed}, expected ${c.status} ${c.needed}`
  );
});

console.log(failures === 0 ? '\nAll 5 cases pass.' : `\n${failures} case(s) failed.`);
