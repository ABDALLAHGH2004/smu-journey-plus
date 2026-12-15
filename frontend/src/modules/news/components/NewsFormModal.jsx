// NewsFormModal.jsx  (News)
// Admin: form to add a news item (every student gets a notification) or to edit one.
// The parent shows it with {showForm && <NewsFormModal ... />}, so useState starts fresh each time.
// Props:
//   news    - the news item to edit, or null for a new one
//   onSave  - async onSave(data). If it throws, the error is shown in the form.
//   onClose - close without saving

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { NEWS_CATEGORIES } from '../constants';

const EMPTY_FORM = { title: '', category: 'announcement', startDate: '', endDate: '', summary: '', body: '' };

function NewsFormModal({ news = null, onSave, onClose }) {
  // When editing, the fields start with the values of the news item.
  const [form, setForm] = useState(
    news
      ? {
          title: news.title,
          category: news.category,
          startDate: news.startDate,
          endDate: news.endDate,
          summary: news.summary,
          body: news.body,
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
    if (form.title.trim().length < 3) newErrors.title = 'Write a title (at least 3 characters).';
    if (!form.startDate) newErrors.startDate = 'Choose the date.';
    // 'YYYY-MM-DD' strings can be compared as text
    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      newErrors.endDate = 'The end date must be after the start date.';
    }
    if (form.summary.trim().length < 10) newErrors.summary = 'Write a short summary (at least 10 characters).';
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
      await onSave({ ...form, title: form.title.trim(), summary: form.summary.trim(), body: form.body.trim() });
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{news ? 'Edit news' : 'Add news'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Form.Group className="mb-3" controlId="newsTitle">
            <Form.Label>Title *</Form.Label>
            <Form.Control
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g. Career fair 2027"
              maxLength={100}
              isInvalid={!!errors.title}
            />
            <Form.Control.Feedback type="invalid">{errors.title}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="newsCategory">
            <Form.Label>Category *</Form.Label>
            <Form.Select value={form.category} onChange={(e) => handleChange('category', e.target.value)}>
              {NEWS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          {/* 2 columns on desktop, 1 column on phones */}
          <Row className="g-3 mb-3">
            <Col sm={6}>
              <Form.Group controlId="newsStart">
                <Form.Label>Date *</Form.Label>
                <Form.Control
                  type="date"
                  value={form.startDate}
                  onChange={(e) => handleChange('startDate', e.target.value)}
                  isInvalid={!!errors.startDate}
                />
                <Form.Control.Feedback type="invalid">{errors.startDate}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group controlId="newsEnd">
                <Form.Label>End date (optional)</Form.Label>
                <Form.Control
                  type="date"
                  value={form.endDate}
                  min={form.startDate}
                  onChange={(e) => handleChange('endDate', e.target.value)}
                  isInvalid={!!errors.endDate}
                />
                <Form.Control.Feedback type="invalid">{errors.endDate}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group controlId="newsSummary">
            <Form.Label>Summary *</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={form.summary}
              onChange={(e) => handleChange('summary', e.target.value)}
              placeholder="One or two sentences"
              maxLength={300}
              isInvalid={!!errors.summary}
            />
            <Form.Control.Feedback type="invalid">{errors.summary}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mt-3" controlId="newsBody">
            <Form.Label>Full text (optional)</Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              value={form.body}
              onChange={(e) => handleChange('body', e.target.value)}
              placeholder="Program, speakers, how to register…"
              maxLength={3000}
            />
            {!news && <Form.Text>All students will get a notification.</Form.Text>}
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : news ? 'Save changes' : 'Publish'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default NewsFormModal;
