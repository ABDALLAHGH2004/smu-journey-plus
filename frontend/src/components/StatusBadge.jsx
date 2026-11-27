// StatusBadge.jsx
// Soft colored pill for a status, so every module shows statuses the same way.
// <StatusBadge status="pending" />  -> light orange "Pending" pill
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

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || 'neutral';
  // "in_progress" -> "In progress"
  const text = status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  return <span className={`status-pill status-pill--${color}`}>{text}</span>;
}

export default StatusBadge;
