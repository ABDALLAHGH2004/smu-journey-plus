// StudentAbsences.jsx
// Student view of /absences: one card per course (count + colored bar + warning),
// the "Justify an absence" form, and the list of my justifications.
// The absences are recorded by the professors; an approved justification removes one.

import { useState, useCallback } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkCheck, PencilSquare, Trash } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ErrorState from '../../../../components/ErrorState';
import PageNav from '../../../../components/PageNav';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getMyCourses } from '../../../../services/courseService';
import {
  getMyJustifications,
  submitJustification,
  updateJustification,
  deleteJustification,
} from '../../services/absenceService';
import CourseAbsenceCard from './CourseAbsenceCard';
import JustificationCard from './JustificationCard';
import ProofButton from './ProofButton';
import JustifyAbsenceModal from './JustifyAbsenceModal';

function StudentAbsences() {
  const { showToast } = useNotifications();

  const [page, setPage] = useState(1); // page of my justifications
  // My courses and one page of my justifications, at the same time.
  const load = useCallback(async () => {
    const [courses, justifications] = await Promise.all([getMyCourses(), getMyJustifications(page)]);
    return { courses, justifications };
  }, [page]);
  const { data, error, reload } = useLoad(load);

  // null = form closed, '' = open with no course chosen, an id = open for that course
  const [formCourseId, setFormCourseId] = useState(null);
  const [toEdit, setToEdit] = useState(null); // justification open in the form
  const [toDelete, setToDelete] = useState(null); // justification waiting for "Are you sure?"

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;
  const { courses, justifications } = data;

  // Both are called by JustifyAbsenceModal. If the server refuses, the form shows its message.
  // The form works with my course cards (enrollment ids); the server wants the course id.
  const toApi = (form) => ({
    ...form,
    courseId: courses.find((c) => c.id === form.courseId).courseId,
    proofFile: form.proof ? form.proof.file : null,
  });

  const handleSave = async (form) => {
    await submitJustification(toApi(form)); // the server also notifies the admins
    showToast('Justification sent! An administrator will review it.', 'success');
    setFormCourseId(null);
    reload();
  };

  const handleEdit = async (form) => {
    await updateJustification(toEdit.id, toApi(form));
    showToast('Justification updated.', 'success');
    setToEdit(null);
    reload();
  };

  const handleDelete = async () => {
    await deleteJustification(toDelete.id);
    showToast('Justification deleted.', 'success');
    reload();
  };

  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        <Button variant="primary" onClick={() => setFormCourseId('')}>
          <PlusLg className="me-1" /> Justify an absence
        </Button>
      </div>

      {/* 1 card per row on phones, 2 on tablets, 3 on desktop */}
      <Row xs={1} sm={2} xl={3} className="g-3">
        {courses.map((course) => (
          <Col key={course.id}>
            <CourseAbsenceCard course={course} onJustify={() => setFormCourseId(course.id)} />
          </Col>
        ))}
      </Row>

      <section>
        <h2 className="rq-section-title">My justifications ({justifications.total})</h2>
        {justifications.total === 0 && (
          <EmptyState
            icon={FileEarmarkCheck}
            title="No justifications yet"
            message="Missed a class for a good reason? Send a proof to have the absence removed."
          />
        )}
        {justifications.items.map((j) => (
          <JustificationCard key={j.id} justification={j}>
            <ProofButton justificationId={j.id}>View proof</ProofButton>
            {j.status === 'pending' && (
              <Button variant="outline-primary" size="sm" onClick={() => setToEdit(j)}>
                <PencilSquare /> Edit
              </Button>
            )}
            {/* An approved one stays: it is the trace of the absence that was removed */}
            {j.status === 'rejected' && (
              <Button variant="outline-danger" size="sm" onClick={() => setToDelete(j)}>
                <Trash /> Delete
              </Button>
            )}
          </JustificationCard>
        ))}
        <PageNav result={justifications} onChange={setPage} label="justifications" />
      </section>

      {formCourseId !== null && (
        <JustifyAbsenceModal
          courses={courses}
          initialCourseId={formCourseId}
          onSave={handleSave}
          onClose={() => setFormCourseId(null)}
        />
      )}
      {toEdit && (
        <JustifyAbsenceModal
          courses={courses}
          initialCourseId={courses.find((c) => c.courseId === toEdit.courseId)?.id || ''}
          justification={toEdit}
          onSave={handleEdit}
          onClose={() => setToEdit(null)}
        />
      )}
      <ConfirmModal
        show={toDelete !== null}
        title="Delete justification"
        message={toDelete && `Delete the rejected justification for ${toDelete.course.code}? Its proof is deleted too.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

export default StudentAbsences;
