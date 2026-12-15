// ActionButton.jsx
// A button for an action that starts right away (no dialog): "Done", "+1 absence", "Mark as read"...
// While the server is working it is disabled and shows a spinner, so a double click can't do it
// twice. If the server refuses, its message is shown in a toast.
//
//   <ActionButton variant="outline-primary" size="sm" icon={<Check />} onClick={() => markDone(id)}>Done</ActionButton>
//
// Props: the same as a React-Bootstrap <Button>, plus
//   onClick - an async function
//   icon    - optional; replaced by the spinner while working

import { useState } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { useNotifications } from '../context/NotificationContext';

function ActionButton({ onClick, icon = null, disabled = false, children, ...buttonProps }) {
  const { showToast } = useNotifications();
  const [working, setWorking] = useState(false);

  const handleClick = async () => {
    setWorking(true);
    try {
      await onClick();
    } catch (error) {
      showToast(error.message, 'danger');
    }
    setWorking(false);
  };

  return (
    <Button {...buttonProps} onClick={handleClick} disabled={disabled || working}>
      {working ? <Spinner size="sm" animation="border" aria-label="Please wait" /> : icon} {children}
    </Button>
  );
}

export default ActionButton;
