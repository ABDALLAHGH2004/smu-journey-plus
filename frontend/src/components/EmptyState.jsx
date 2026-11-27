// EmptyState.jsx
// A friendly box when there is nothing to show ("No bookings yet").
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
      {/* the icon sits in a soft blue square */}
      <div className="empty-state__icon" aria-hidden="true">
        <Icon size={28} />
      </div>
      <h3 className="h5 mb-2">{title}</h3>
      {message && <p className="text-muted-custom mb-3">{message}</p>}
      {children}
      {action}
    </div>
  );
}

export default EmptyState;
