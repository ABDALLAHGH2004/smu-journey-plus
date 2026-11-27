// ExamTypeBadge.jsx  (Module 4 – Academic Progress)
// Colored badge for the type of an exam: Midterm, Final, Makeup.
// <ExamTypeBadge type="final" />

import { Badge } from 'react-bootstrap';
import { EXAM_TYPES } from '../../constants';

function ExamTypeBadge({ type }) {
  const info = EXAM_TYPES[type] || { label: type, color: 'secondary' };
  return (
    // dark text on yellow, white on the other colors (same rule as StatusBadge)
    <Badge bg={info.color} text={info.color === 'warning' ? 'dark' : undefined} className="status-badge">
      {info.label}
    </Badge>
  );
}

export default ExamTypeBadge;
