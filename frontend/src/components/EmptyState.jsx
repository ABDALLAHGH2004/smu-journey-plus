// EmptyState.jsx
// A box when there is nothing to show ("No bookings yet"): a quiet grey icon, a serif title, a line.
// Props:
//   icon    - an icon component from react-bootstrap-icons (optional)
//   title   - main text
//   message - smaller text under the title (optional)
//   action  - a button or link to show under the text (optional)
//   children - any extra content (optional), e.g. a list

import { Inbox } from 'react-bootstrap-icons';

function EmptyState({ icon: Icon = Inbox, title, message, action, children }) {
  return (
    <div className="empty-state card-surface">
      <div className="empty-state__icon" aria-hidden="true">
        <Icon size={28} />
      </div>
      <h2 className="empty-state__title">{title}</h2>
      {message && <p className="text-muted-custom mb-3">{message}</p>}
      {children}
      {action}
    </div>
  );
}

export default EmptyState;
