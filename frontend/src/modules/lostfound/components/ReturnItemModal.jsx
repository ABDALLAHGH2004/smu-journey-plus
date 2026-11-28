// ReturnItemModal.jsx
// "Mark as returned": asks for the missing person before closing the post.
//   LOST item  (I lost it and got it back) -> "Who found it?"
//   FOUND item (I found it and gave it back) -> "Who got it back?"
// The person can be typed as a name, or as a MedTech email: if that email has an account,
// the server links the user and notifies them.
// Props:
//   item      - the item being returned
//   onConfirm - async onConfirm({ finder } or { returnedTo }). If it throws, the error is shown here.
//   onClose   - close without saving

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';

function ReturnItemModal({ item, onConfirm, onClose }) {
  const isLost = item.type === 'lost';
  const [person, setPerson] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!person.trim()) {
      setError(isLost ? 'Please tell us who found it.' : 'Please tell us who got it back.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      // The server expects { finder } for a lost item and { returnedTo } for a found item.
      await onConfirm(isLost ? { finder: person.trim() } : { returnedTo: person.trim() });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Mark as returned</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <p className="mb-3">
            {isLost ? (
              <>Great news, you got <strong>{item.title}</strong> back! Who found it?</>
            ) : (
              <>
                You found <strong>{item.title}</strong>. Who got it back?
              </>
            )}
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form.Group controlId="returnPerson">
            <Form.Label>{isLost ? 'Who found it?' : 'Who got it back?'}</Form.Label>
            <Form.Control
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              placeholder="Name, or their @medtech.tn email"
              maxLength={100}
              autoFocus
            />
            <Form.Text className="text-muted-custom">
              With a MedTech email, we link their account and thank them with a notification.
            </Form.Text>
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : 'Mark as returned'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default ReturnItemModal;
