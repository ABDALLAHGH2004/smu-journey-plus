// ProofButton.jsx
// "View proof" button: downloads the private file (with the login token) and opens it in a new tab.
// Spinner while it loads; a toast if the server refuses or the file is gone.
// Props:
//   justificationId - whose proof
//   children        - the text of the button

import { useState } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { BoxArrowUpRight } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { openProof } from '../../services/absenceService';

function ProofButton({ justificationId, children }) {
  const { showToast } = useNotifications();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await openProof(justificationId);
    } catch (error) {
      showToast(error.message, 'danger');
    }
    setLoading(false);
  };

  return (
    <Button variant="outline-primary" size="sm" onClick={handleClick} disabled={loading}>
      {loading ? <Spinner size="sm" animation="border" className="me-1" /> : <BoxArrowUpRight className="me-1" />}
      {children}
    </Button>
  );
}

export default ProofButton;
