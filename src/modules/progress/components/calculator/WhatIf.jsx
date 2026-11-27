// WhatIf.jsx  (Module 4 – Academic Progress)
// "If I get __ on the final" -> my final total, letter grade and MedTech outcome:
// "Fail" (< 45), "Passed, no full credit" (45 to 49.9) or "Full credit" (50+).
// Props:
//   course - the selected course
// The parent gives it key={course.id}, so the input is emptied when the course changes
// (a new key = a new component with fresh state).

import { useState } from 'react';
import { Form, InputGroup, Badge } from 'react-bootstrap';
import { GRADE_STATUS_LABELS } from '../../../../services/courseService';
import { getWhatIf } from '../../services/progressService';

// Badge color of each outcome.
const STATUS_COLORS = { fail: 'danger', passed: 'warning', full: 'success' };

function WhatIf({ course }) {
  const [value, setValue] = useState(''); // what the user typed (text)

  // A valid score is a number between 0 and 100.
  const score = Number(value);
  const isValid = value !== '' && score >= 0 && score <= 100;
  const result = isValid ? getWhatIf(course, score) : null;

  return (
    <>
      <Form.Label htmlFor="what-if-score">If I get … on the final</Form.Label>
      <InputGroup hasValidation>
        <Form.Control
          id="what-if-score"
          type="number"
          min={0}
          max={100}
          step="0.5"
          placeholder="e.g. 70"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          isInvalid={value !== '' && !isValid}
        />
        <InputGroup.Text>/100</InputGroup.Text>
        <Form.Control.Feedback type="invalid">Enter a score between 0 and 100.</Form.Control.Feedback>
      </InputGroup>

      {result && (
        <div className="mt-3 d-flex flex-wrap align-items-center gap-2">
          <span>
            Final total: <strong>{result.total}/100</strong> → <strong>{result.letter}</strong>
          </span>
          <Badge bg={STATUS_COLORS[result.status]} className="status-badge">
            {GRADE_STATUS_LABELS[result.status]}
          </Badge>
        </div>
      )}
    </>
  );
}

export default WhatIf;
