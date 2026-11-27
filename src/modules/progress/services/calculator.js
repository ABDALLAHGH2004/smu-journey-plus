// calculator.js  (Module 4 – Academic Progress)
// The math of the final exam calculator. PURE functions: no data, no storage, no imports.
// That is why the small test script (checkCalculator.js) can run them with plain node.
// The pages use them through progressService.js.
//
// A course looks like this (from courseService / seed.js). weight is in %, score is /100:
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
// Worked example (CS210, target = 60 to pass):
//   1. earned = 78 × 0.20 + 71 × 0.30 + 85 × 0.10 = 15.6 + 21.3 + 8.5 = 45.4 points
//   2. still missing = 60 − 45.4 = 14.6 points
//   3. the final is worth 40% -> each point on the final gives 0.40 points
//   4. needed = 14.6 ÷ 0.40 = 36.5   -> "You need at least 36.5/100 on the final"
//
// Three possible answers:
//   needed <= 0    -> 'reached'    (even 0 on the final is enough)
//   needed > 100   -> 'impossible' (you can't get more than 100)
//   otherwise      -> 'possible'
//
// ============================ 5 EXAMPLE CASES ================================
// (checked by checkCalculator.js:  node src/modules/progress/services/checkCalculator.js)
//
// | # | Components (score/weight)                    | Final | Target | Earned | Expected answer       |
// |---|----------------------------------------------|-------|--------|--------|-----------------------|
// | 1 | Quizzes 78/20, Midterm 71/30, Project 85/10  |  40%  |   60   |  45.4  | possible, 36.5        |
// | 2 | Labs 92/15, Midterm 84/25, Project 90/30     |  30%  |   60   |  61.8  | reached (0 is enough) |
// | 3 | Homework 30/20, Midterm 22/35                |  45%  |   60   |  13.7  | impossible, 102.9     |
// | 4 | Coursework 60/50                             |  50%  |   60   |  30    | possible, 60          |
// | 5 | same as case 1, aiming for a B               |  40%  |   83   |  45.4  | possible, 94          |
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

// Score needed on the final to reach targetScore (e.g. 60 to pass, 83 for a B).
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
// Example (CS210): 45.4 + 70 × 0.40 = 73.4
export function getFinalTotal(course, finalScore) {
  const final = getFinalComponent(course);
  return round1(getEarnedPoints(course) + (finalScore * final.weight) / 100);
}
