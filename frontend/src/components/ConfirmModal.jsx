// ConfirmModal.jsx
// "Are you sure?" dialog before deleting / cancelling something.
// It stays open with a spinner until the server has answered, then closes.
// If the action fails, the server's message is shown here and the dialog stays open.
//
// const [showConfirm, setShowConfirm] = useState(false);
// <ConfirmModal
//   show={showConfirm}
//   title="Cancel booking"
//   message="Do you really want to cancel this booking?"
//   confirmText="Yes, cancel"
//   variant="danger"
//   onConfirm={handleCancel}          async function; if it throws, the error is shown
//   onClose={() => setShowConfirm(false)}
// />

import { useState } from 'react';
import { Modal, Button, Alert, Spinner } from 'react-bootstrap';

function ConfirmModal({
  show,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  onConfirm,
  onClose,
}) {
  const [working, setWorking] = useState(false); // true while the server is working
  const [error, setError] = useState('');

  const handleClose = () => {
    if (working) return; // the action has started: wait for its result
    setError('');
    onClose();
  };

  const handleConfirm = async () => {
    setWorking(true);
    setError('');
    try {
      await onConfirm(); // wait for the server
      onClose();
    } catch (err) {
      setError(err.message);
    }
    setWorking(false);
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      {(message || error) && (
        <Modal.Body>
          {message}
          {error && (
            <Alert variant="danger" className="mt-3 mb-0">
              {error}
            </Alert>
          )}
        </Modal.Body>
      )}
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={handleClose} disabled={working}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={handleConfirm} disabled={working}>
          {working ? <Spinner size="sm" animation="border" /> : confirmText}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ConfirmModal;
