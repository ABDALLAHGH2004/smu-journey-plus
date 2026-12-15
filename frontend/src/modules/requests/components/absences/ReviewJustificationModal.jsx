// ReviewJustificationModal.jsx
// Admin: look at the proof and approve or reject a justification.
// Approve removes one absence from the student's count (done by the service).
// Props:
//   justification - the justification (with .course)
//   studentName
//   onApprove     - async onApprove(note). If it throws, the error is shown.
//   onReject      - async onReject(reason). Same.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { FileEarmarkPdf } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import ProofImage from './ProofImage';
import ProofButton from './ProofButton';
import { ABSENCE_REASONS, labelOf } from '../../constants';
import { formatDate } from '../../../../utils/dates';

function ReviewJustificationModal({ justification, studentName, onApprove, onReject, onClose }) {
  const j = justification; // shorter name
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(''); // 'approve' or 'reject' while the server works, '' otherwise
  const isPending = j.status === 'pending';

  // Same saving / error handling for both buttons. name: which one shows the spinner.
  const decide = async (name, action) => {
    setSaving(name);
    setError('');
    try {
      await action(note);
    } catch (err) {
      setError(err.message);
      setSaving('');
    }
  };

  const handleReject = () => {
    if (!note.trim()) {
      setError('Please give a reason for the rejection.');
      return;
    }
    decide('reject', onReject);
  };

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 flex-wrap">
          Justification <StatusBadge status={j.status} />
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <dl className="rq-details">
          <dt>Student</dt>
          <dd>{studentName}</dd>
          <dt>Course</dt>
          <dd>
            {j.course.code} – {j.course.name}
          </dd>
          <dt>Absence date</dt>
          <dd>{formatDate(j.absenceDate)}</dd>
          <dt>Reason</dt>
          <dd>{labelOf(ABSENCE_REASONS, j.reason)}</dd>
          {j.details && (
            <>
              <dt>Details</dt>
              <dd>{j.details}</dd>
            </>
          )}
          {!isPending && (
            <>
              <dt>Decision</dt>
              <dd>
                {formatDate(j.reviewedAt)}
                {j.decisionNote && ` · ${j.decisionNote}`}
              </dd>
            </>
          )}
        </dl>

        {/* The proof: an image is shown here; a PDF opens in a new tab */}
        <h2 className="h6 mb-2">Proof</h2>
        {j.proof.isImage && <ProofImage justificationId={j.id} alt={`Proof sent by ${studentName}`} />}
        <div className="rq-proof-file">
          {!j.proof.isImage && <FileEarmarkPdf size={20} />}
          <span>{j.proof.name}</span>
          <span className="ms-auto">
            <ProofButton justificationId={j.id}>{j.proof.isImage ? 'Open full size' : 'Open PDF'}</ProofButton>
          </span>
        </div>

        {isPending && (
          <>
            {error && <Alert variant="danger">{error}</Alert>}
            <Form.Group controlId="reviewNote">
              <Form.Label>Note for the student (required to reject)</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. The certificate does not cover this date"
              />
            </Form.Group>
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose} disabled={saving !== ''}>
          Close
        </Button>
        {isPending && (
          <>
            <Button variant="danger" onClick={handleReject} disabled={saving !== ''}>
              {saving === 'reject' ? <Spinner size="sm" animation="border" /> : 'Reject'}
            </Button>
            <Button variant="primary" onClick={() => decide('approve', onApprove)} disabled={saving !== ''}>
              {saving === 'approve' ? <Spinner size="sm" animation="border" /> : 'Approve (−1 absence)'}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
}

export default ReviewJustificationModal;
