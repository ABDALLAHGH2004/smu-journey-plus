// calculator.js  (Module 4 – Academic Progress)
// The math of the final exam calculator. PURE functions: no data, no storage, no imports.
// That is why the small test script (checkCalculator.js) can run them with plain node.
// The pages use them through progressService.js.
//
// A course looks like this (from courseService, i.e. GET /api/enrollments/me). weight is in %, score is /100:
//   { components: [ { name: 'Quizzes', weight: 20, score: 78 },
//                   { name: 'Midterm', weight: 30, score: 71 },
//                   { name: 'Project', weight: 10, score: 85 },
//                   { name: 'Final',   weight: 40, score: null } ] }
//
// ================================ THE FORMULA ================================
//   final total = sum of (score × weight / 100) for every component
//
//   We know every score except the final, so:
//     target = earned + needed × finalWeight / 100
//   =>  needed = (target − earned) ÷ (finalWeight / 100)
//
// MedTech rule: PASS at 45/100, FULL CREDIT at 50/100 (backend/config/rules.js, sent by GET /api/config).
// The calculator runs the formula TWICE: once with target = 45, once with target = 50.
//
// Worked example (MATH348: Homework 30 (20%), Midterm 22 (35%), Final 45%):
//   1. earned = 30 × 0.20 + 22 × 0.35 = 6 + 7.7 = 13.7 points
//   2. the final is worth 45% -> each point on the final gives 0.45 points
//   3. to pass:        (45 − 13.7) ÷ 0.45 = 31.3 ÷ 0.45 = 69.56 -> 69.6/100
//   4. for full credit: (50 − 13.7) ÷ 0.45 = 36.3 ÷ 0.45 = 80.67 -> 80.7/100
//   Check: 13.7 + 69.6 × 0.45 = 45.02 ✓     13.7 + 80.7 × 0.45 = 50.02 ✓
//   (we round UP, so "at least X" is always enough)
//
// Three possible answers, for EACH goal:
//   needed <= 0    -> 'reached'    (even 0 on the final is enough)
//   needed > 100   -> 'impossible' (you can't get more than 100)
//   otherwise      -> 'possible'
//
// =============================== EXAMPLE CASES ===============================
// (checked by checkCalculator.js:  node src/modules/progress/services/checkCalculator.js)
//
// | # | Components (score/weight)                  | Final | Earned | To pass (45)     | Full credit (50)  |
// |---|--------------------------------------------|-------|--------|------------------|-------------------|
// | 1 | Homework 30/20, Midterm 22/35  (MATH348)   |  45%  |  13.7  | possible, 69.6   | possible, 80.7    |
// | 2 | Quizzes 78/20, Midterm 71/30, Project 85/10|  40%  |  45.4  | reached          | possible, 11.5    |
// | 3 | Labs 92/15, Midterm 84/25, Project 90/30   |  30%  |  61.8  | reached          | reached           |
// | 4 | Quizzes 30/20, Midterm 18/30, Project 15/20|  30%  |  14.4  | impossible, 102  | impossible, 118.7 |
// | 5 | Coursework 25/70                           |  30%  |  17.5  | possible, 91.7   | impossible, 108.4 |
// | 6 | Coursework 90/50  (exactly 45)             |  50%  |  45    | reached          | possible, 10      |
// | 7 | Coursework 100/50 (exactly 50)             |  50%  |  50    | reached          | reached           |
// | 8 | Coursework 60/50                           |  50%  |  30    | possible, 30     | possible, 40      |
// | 9 | same as case 2, aiming for a B (83)        |  40%  |  45.4  | possible, 94 (target 83)             |
// =============================================================================

// Round to 1 decimal: 45.400000000000006 -> 45.4
function round1(value) {
  return Math.round(value * 10) / 10;
}

// The final exam component of a course (every course in our data has one called 'Final').
export function getFinalComponent(course) {
  return course.components.find((c) => c.name === 'Final');
}

// Points already earned (out of 100) from every component except the final.
// A component that has no score yet counts as 0 (worst case).
export function getEarnedPoints(course) {
  const final = getFinalComponent(course);
  return course.components
    .filter((c) => c !== final)
    .reduce((sum, c) => sum + ((c.score ?? 0) * c.weight) / 100, 0);
}

// Score needed on the final to reach targetScore (e.g. 45 to pass, 50 for full credit, 83 for a B).
// Returns { status, needed, earned, finalWeight, target, missing }
//   status:  'possible' | 'reached' | 'impossible'
//   needed:  score needed on the final (0 when 'reached', more than 100 when 'impossible')
//   missing: names of other components that are not graded yet (counted as 0)
export function getRequiredFinalScore(course, targetScore) {
  const final = getFinalComponent(course);
  const finalWeight = final.weight / 100; // 40% -> 0.40

  // Step 1: points already earned from the other components.
  const earned = getEarnedPoints(course);

  // Step 2: the formula. needed = (target − earned) ÷ final weight
  const exactNeeded = (targetScore - earned) / finalWeight;

  // Step 3: round UP to 1 decimal, so "at least X" is always enough.
  // (We first round to 2 decimals to remove tiny computer errors like 36.50000000001.)
  const needed = Math.ceil(Math.round(exactNeeded * 100) / 10) / 10;

  // Components (other than the final) that still have no score.
  const missing = course.components.filter((c) => c !== final && c.score === null).map((c) => c.name);

  const result = { needed, earned: round1(earned), finalWeight: final.weight, target: targetScore, missing };

  // Step 4: which of the 3 cases?
  if (needed <= 0) return { ...result, status: 'reached', needed: 0 };
  if (needed > 100) return { ...result, status: 'impossible' };
  return { ...result, status: 'possible' };
}

// "What if I get finalScore on the final?" -> the final total of the course (out of 100).
// Example (MATH348): 13.7 + 69.6 × 0.45 = 45.02 -> 45 (passed, no full credit)
export function getFinalTotal(course, finalScore) {
  const final = getFinalComponent(course);
  return round1(getEarnedPoints(course) + (finalScore * final.weight) / 100);
}
