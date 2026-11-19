// ConfirmModal.jsx
// "Are you sure?" dialog before deleting / cancelling something.
//
// const [showConfirm, setShowConfirm] = useState(false);
// <ConfirmModal
//   show={showConfirm}
//   title="Cancel booking"
//   message="Do you really want to cancel this booking?"
//   confirmText="Yes, cancel"
//   variant="danger"
//   onConfirm={handleCancel}
//   onClose={() => setShowConfirm(false)}
// />

import { Modal, Button } from 'react-bootstrap';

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
  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      {message && <Modal.Body>{message}</Modal.Body>}
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={handleConfirm}>
          {confirmText}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ConfirmModal;
