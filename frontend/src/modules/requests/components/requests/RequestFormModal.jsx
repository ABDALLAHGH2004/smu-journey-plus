// RequestFormModal.jsx
// Student: form to request an official document, or to correct a request that is still pending.
// The parent shows it with {showForm && <RequestFormModal ... />}, so useState starts fresh each time.
// Props:
//   request - the request to edit, or null for a new one
//   onSave  - async onSave(data). If it throws, the error is shown in the form.
//   onClose - close without saving

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { DOC_TYPES, LANGUAGES } from '../../constants';

const EMPTY_FORM = { type: '', otherText: '', language: 'fr', copies: 1, comment: '' };

function RequestFormModal({ request = null, onSave, onClose }) {
  // Same fields for both uses; when editing, they start with the values of the request.
  const [form, setForm] = useState(
    request
      ? {
          type: request.type,
          otherText: request.otherText,
          language: request.language,
          copies: request.copies,
          comment: request.comment,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [saveError, setSaveError] = useState(''); // error from the service
  const [saving, setSaving] = useState(false);

  // Change one field, keep the others.
  const handleChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.type) newErrors.type = 'Choose a document type.';
    if (form.type === 'other' && !form.otherText.trim()) newErrors.otherText = 'Describe the document you need.';
    if (form.copies < 1 || form.copies > 3) newErrors.copies = 'Choose 1 to 3 copies.';
    return newErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        ...form,
        // the free text only matters for "other"
        otherText: form.type === 'other' ? form.otherText.trim() : '',
        comment: form.comment.trim(),
      });
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{request ? 'Edit request' : 'New request'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Form.Group className="mb-3" controlId="requestType">
            <Form.Label>Document *</Form.Label>
            <Form.Select
              value={form.type}
              onChange={(e) => handleChange('type', e.target.value)}
              isInvalid={!!errors.type}
            >
              <option value="">Choose…</option>
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid">{errors.type}</Form.Control.Feedback>
          </Form.Group>

          {/* Only shown for "Other" */}
          {form.type === 'other' && (
            <Form.Group className="mb-3" controlId="requestOtherText">
              <Form.Label>Which document? *</Form.Label>
              <Form.Control
                value={form.otherText}
                onChange={(e) => handleChange('otherText', e.target.value)}
                placeholder="e.g. Certificate of good conduct"
                maxLength={80}
                isInvalid={!!errors.otherText}
              />
              <Form.Control.Feedback type="invalid">{errors.otherText}</Form.Control.Feedback>
            </Form.Group>
          )}

          {/* 2 columns on desktop, 1 column on phones */}
          <Row className="g-3 mb-3">
            <Col sm={6}>
              <Form.Group controlId="requestLanguage">
                <Form.Label>Language *</Form.Label>
                <Form.Select value={form.language} onChange={(e) => handleChange('language', e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group controlId="requestCopies">
                <Form.Label>Copies *</Form.Label>
                <Form.Select
                  value={form.copies}
                  // the select gives a text: Number() turns '2' into 2
                  onChange={(e) => handleChange('copies', Number(e.target.value))}
                  isInvalid={!!errors.copies}
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.copies}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group controlId="requestComment">
            <Form.Label>Comment (optional)</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={form.comment}
              onChange={(e) => handleChange('comment', e.target.value)}
              placeholder="e.g. What the document is for"
              maxLength={300}
            />
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : request ? 'Save changes' : 'Send request'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default RequestFormModal;
