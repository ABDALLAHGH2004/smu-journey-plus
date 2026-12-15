// StatusBadge.jsx
// Soft colored pill for a status, so every module shows statuses the same way.
// <StatusBadge status="pending" />  -> light orange "Pending" pill
// <StatusBadge status="lost" boxed /> -> the same, in a solid box: use it on top of a photo
// Colors come from the style guide: pending = warning, in progress = info, ready = success...

// status -> color of the pill. Add new statuses here if your module needs them.
const STATUS_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  booked: 'info',
  cancelled: 'neutral',
  done: 'success',
  no_show: 'danger',
  ready: 'success',
  in_progress: 'info',
  collected: 'neutral',
  open: 'info',
  lost: 'danger',
  found: 'success',
  returned: 'neutral',
};

function StatusBadge({ status, boxed = false }) {
  const color = STATUS_COLORS[status] || 'neutral';
  // "in_progress" -> "In progress"
  const text = status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  const boxedClass = boxed ? 'status-pill--boxed' : '';
  return <span className={`status-pill status-pill--${color} ${boxedClass}`}>{text}</span>;
}

export default StatusBadge;
