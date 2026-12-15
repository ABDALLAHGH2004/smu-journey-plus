// JustifyAbsenceModal.jsx
// Student: send a proof for an absence (course, date, reason, image or PDF), or correct a
// justification that is still pending (then the proof already sent is kept unless a new one is chosen).
// The parent shows it with {show && <JustifyAbsenceModal ... />}, so useState starts fresh each time.
// Props:
//   courses         - the student's courses
//   initialCourseId - course chosen in advance (when opened from a course card), or ''
//   justification   - the justification to edit, or null for a new one
//   onSave          - async onSave(data). If it throws, the error is shown in the form.
//   onClose

import { useState, useRef } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { FileEarmarkPdf } from 'react-bootstrap-icons';
import { ABSENCE_REASONS } from '../../constants';
import { todayString } from '../../../../utils/dates';
import { MAX_UPLOAD_MB, MAX_UPLOAD_SIZE, PROOF_TYPES } from '../../../../services/config';

function JustifyAbsenceModal({ courses, initialCourseId, justification = null, onSave, onClose }) {
  const [form, setForm] = useState({
    courseId: initialCourseId,
    absenceDate: justification ? justification.absenceDate : todayString(),
    reason: justification ? justification.reason : '',
    details: justification ? justification.details : '',
    proof: null, // { name, type, data (for the preview), file (sent to the server) }
  });
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null); // lets us clear the file input

  const handleChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  // Proof: check type and size, then read it only to show a preview.
  // (The File itself is what we send; the server checks the type and the size again.)
  const handleProofChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!PROOF_TYPES.includes(file.type)) {
      setErrors((current) => ({ ...current, proof: 'Please choose an image (JPG, PNG, WebP, GIF) or a PDF file.' }));
      event.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      setErrors((current) => ({ ...current, proof: `The file is too big (max ${MAX_UPLOAD_MB} MB).` }));
      event.target.value = ''; // clear the input so the same file can be picked again later
      return;
    }

    const reader = new FileReader();
    // onload runs when the file has been read (reading is asynchronous)
    reader.onload = () => {
      handleChange('proof', { name: file.name, type: file.type, data: reader.result, file });
      setErrors((current) => ({ ...current, proof: undefined }));
    };
    reader.readAsDataURL(file);
  };

  const removeProof = () => {
    handleChange('proof', null);
    fileInputRef.current.value = '';
  };

  const validate = () => {
    const newErrors = {};
    if (!form.courseId) newErrors.courseId = 'Choose a course.';
    if (!form.absenceDate) newErrors.absenceDate = 'Date is required.';
    // 'YYYY-MM-DD' texts can be compared directly
    else if (form.absenceDate > todayString()) newErrors.absenceDate = 'The date cannot be in the future.';
    if (!form.reason) newErrors.reason = 'Choose a reason.';
    // When editing, the server already has a proof
    if (!form.proof && !justification) newErrors.proof = 'Add a proof (image or PDF).';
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
      await onSave({ ...form, details: form.details.trim() });
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{justification ? 'Edit justification' : 'Justify an absence'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          {/* 3 columns on desktop, 1 column on phones */}
          <Row className="g-3 mb-3">
            <Col md={4}>
              <Form.Group controlId="justifyCourse">
                <Form.Label>Course *</Form.Label>
                <Form.Select
                  value={form.courseId}
                  onChange={(e) => handleChange('courseId', e.target.value)}
                  isInvalid={!!errors.courseId}
                >
                  <option value="">Choose…</option>
                  {/* A course without absences has nothing to justify */}
                  {courses.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.absences === 0}>
                      {c.code} ({c.absences} absence{c.absences === 1 ? '' : 's'})
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.courseId}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="justifyDate">
                <Form.Label>Date of the absence *</Form.Label>
                <Form.Control
                  type="date"
                  value={form.absenceDate}
                  max={todayString()}
                  onChange={(e) => handleChange('absenceDate', e.target.value)}
                  isInvalid={!!errors.absenceDate}
                />
                <Form.Control.Feedback type="invalid">{errors.absenceDate}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="justifyReason">
                <Form.Label>Reason *</Form.Label>
                <Form.Select
                  value={form.reason}
                  onChange={(e) => handleChange('reason', e.target.value)}
                  isInvalid={!!errors.reason}
                >
                  <option value="">Choose…</option>
                  {ABSENCE_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.reason}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="justifyDetails">
            <Form.Label>Details (optional)</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={form.details}
              onChange={(e) => handleChange('details', e.target.value)}
              placeholder="e.g. Flu, the doctor gave me two days of rest"
              maxLength={300}
            />
          </Form.Group>

          <Form.Group controlId="justifyProof">
            <Form.Label>
              {justification ? `New proof (optional, now: ${justification.proof.name})` : 'Proof *'} (image or PDF, max{' '}
              {MAX_UPLOAD_MB} MB)
            </Form.Label>
            <Form.Control
              type="file"
              accept={PROOF_TYPES.join(',')}
              ref={fileInputRef}
              onChange={handleProofChange}
              isInvalid={!!errors.proof}
            />
            <Form.Control.Feedback type="invalid">{errors.proof}</Form.Control.Feedback>
          </Form.Group>

          {/* Preview: the image itself, or the file name for a PDF */}
          {form.proof && (
            <div className="mt-3">
              {form.proof.type.startsWith('image/') ? (
                <img src={form.proof.data} alt="Proof preview" className="rq-proof-preview" />
              ) : (
                <div className="rq-proof-file">
                  <FileEarmarkPdf size={20} /> {form.proof.name}
                </div>
              )}
              <Button variant="outline-danger" size="sm" onClick={removeProof}>
                Remove file
              </Button>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : justification ? 'Save changes' : 'Send justification'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default JustifyAbsenceModal;
