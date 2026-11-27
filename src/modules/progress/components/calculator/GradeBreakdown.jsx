// GradeBreakdown.jsx  (Module 4 – Academic Progress)
// Table of the grade components of a course: weight, my score, points earned.
// Points = score × weight / 100 (e.g. 78 on quizzes worth 20% = 15.6 points out of 100).
// Props:
//   course - a course from getCalculatorData() (has components, average)

import { getLetterGrade } from '../../../../services/courseService';

function GradeBreakdown({ course }) {
  return (
    <table className="pg-table">
      <thead>
        <tr>
          <th>Component</th>
          <th className="pg-num">Weight</th>
          <th className="pg-num">Score</th>
          <th className="pg-num">Points</th>
        </tr>
      </thead>
      <tbody>
        {course.components.map((c) => (
          <tr key={c.name}>
            <td>{c.name}</td>
            <td className="pg-num">{c.weight}%</td>
            {/* score null = not graded yet */}
            <td className="pg-num">{c.score === null ? <span className="pg-small">—</span> : `${c.score}/100`}</td>
            <td className="pg-num">{c.score === null ? '—' : Math.round(c.score * c.weight) / 100}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3}>Current average (graded parts only)</td>
          <td className="pg-num">
            {course.average === null ? '—' : `${course.average} (${getLetterGrade(course.average)})`}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

export default GradeBreakdown;
