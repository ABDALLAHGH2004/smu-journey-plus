// StudentAbsences.jsx
// Student view of /absences: one card per course (count + colored bar + warning),
// the "Justify an absence" form, and the list of my justifications.
// The absences are recorded by the professors; an approved justification removes one.

import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkCheck, Eye } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getMyCourses } from '../../../../services/courseService';
import { getMyJustifications, submitJustification, openProof } from '../../services/absenceService';
import CourseAbsenceCard from './CourseAbsenceCard';
import JustificationCard from './JustificationCard';
import JustifyAbsenceModal from './JustifyAbsenceModal';

function StudentAbsences() {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [courses, setCourses] = useState([]);
  const [justifications, setJustifications] = useState([]);
  const [loading, setLoading] = useState(true);
  // null = form closed, '' = open with no course chosen, an id = open for that course
  const [formCourseId, setFormCourseId] = useState(null);

  // Load my courses and my justifications at the same time.
  useEffect(() => {
    Promise.all([getMyCourses(), getMyJustifications()]).then(([courseList, list]) => {
      setCourses(courseList);
      setJustifications(list);
      setLoading(false);
    });
  }, [user.id]);

  const reloadJustifications = useCallback(async () => {
    setJustifications(await getMyJustifications());
  }, []);

  // Called by JustifyAbsenceModal. If the server refuses, the form shows its message.
  // The form works with my course cards (enrollment ids); the server wants the course id.
  // The server also notifies the admins.
  const handleSave = async (data) => {
    const course = courses.find((c) => c.id === data.courseId);
    await submitJustification({ ...data, courseId: course.courseId, proofFile: data.proof.file });
    showToast('Justification sent! An administrator will review it.', 'success');
    setFormCourseId(null);
    reloadJustifications();
  };

  const handleViewProof = (proof) => openProof(proof);

  if (loading) return <LoadingSpinner />;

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

      <h2 className="rq-section-title">My justifications ({justifications.length})</h2>
      {justifications.length === 0 && (
        <EmptyState
          icon={FileEarmarkCheck}
          title="No justifications yet"
          message="Missed a class for a good reason? Send a proof to have the absence removed."
        />
      )}
      {justifications.map((j) => (
        <JustificationCard key={j.id} justification={j}>
          <Button variant="outline-primary" size="sm" onClick={() => handleViewProof(j.proof)}>
            <Eye className="me-1" /> View proof
          </Button>
        </JustificationCard>
      ))}

      {formCourseId !== null && (
        <JustifyAbsenceModal
          courses={courses}
          initialCourseId={formCourseId}
          onSave={handleSave}
          onClose={() => setFormCourseId(null)}
        />
      )}
    </>
  );
}

export default StudentAbsences;
