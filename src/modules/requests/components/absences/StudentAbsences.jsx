// StudentAbsences.jsx
// Student view of /absences: one card per course (count + colored bar + warning),
// the "Justify an absence" form, and the list of my justifications.

import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkCheck, Eye } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getCoursesByStudent } from '../../../../services/courseService';
import { getUsersByRole } from '../../../../services/userService';
import { getMyJustifications, submitJustification, openProof } from '../../services/absenceService';
import { formatDate } from '../../constants';
import CourseAbsenceCard from './CourseAbsenceCard';
import JustificationCard from './JustificationCard';
import JustifyAbsenceModal from './JustifyAbsenceModal';

function StudentAbsences() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [courses, setCourses] = useState([]);
  const [justifications, setJustifications] = useState([]);
  const [loading, setLoading] = useState(true);
  // null = form closed, '' = open with no course chosen, 'c3' = open for that course
  const [formCourseId, setFormCourseId] = useState(null);

  // Load my courses and my justifications at the same time.
  useEffect(() => {
    Promise.all([getCoursesByStudent(user.id), getMyJustifications(user.id)]).then(([courseList, list]) => {
      setCourses(courseList);
      setJustifications(list);
      setLoading(false);
    });
  }, [user.id]);

  const reloadJustifications = useCallback(async () => {
    setJustifications(await getMyJustifications(user.id));
  }, [user.id]);

  // Called by JustifyAbsenceModal. If the service throws, the form shows the error.
  const handleSave = async (data) => {
    const justification = await submitJustification(data, user.id);
    const course = courses.find((c) => c.id === justification.courseId);
    // Tell every admin that a proof is waiting for review.
    const admins = await getUsersByRole('admin');
    admins.forEach((admin) =>
      notify(
        admin.id,
        'New absence justification',
        `${user.firstName} ${user.lastName} justified an absence in ${course.code} (${formatDate(justification.absenceDate)}).`
      )
    );
    showToast('Justification sent! An administrator will review it.', 'success');
    setFormCourseId(null);
    reloadJustifications();
  };

  const handleViewProof = async (proof) => {
    try {
      await openProof(proof);
    } catch {
      showToast('Could not open the proof.', 'danger');
    }
  };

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

      <h3 className="rq-section-title">My justifications ({justifications.length})</h3>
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
