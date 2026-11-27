// StatusBadge.jsx
// Colored badge for a status, so every module shows statuses the same way.
// <StatusBadge status="pending" />  -> yellow "Pending"

import { Badge } from 'react-bootstrap';

// status -> Bootstrap color. Add new statuses here if your module needs them.
const STATUS_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  booked: 'info',
  cancelled: 'secondary',
  done: 'success',
  no_show: 'danger',
  ready: 'success',
  in_progress: 'info',
  collected: 'secondary',
  open: 'info',
  lost: 'danger',
  found: 'success',
  returned: 'secondary',
};

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || 'secondary';
  // "in_progress" -> "In progress"
  const text = status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  return (
    // dark text on yellow, white text on the other colors (easier to read)
    <Badge bg={color} text={color === 'warning' ? 'dark' : undefined} className="status-badge">
      {text}
    </Badge>
  );
}

export default StatusBadge;
