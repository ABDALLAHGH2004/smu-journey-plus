// MyCoursesPage.jsx  (Module 4 – professor only)
// "My courses": the professor picks one of the courses they teach and, for each enrolled
// student, enters the scores of every grade component and records the absences.
//   - scores: one field per component (0–100, empty = not graded yet) + "Save" per student
//   - absences: − / + buttons (the server notifies the student, with a warning near the limit)
// The server checks everything: 0–100, only the professor of THAT course, absences never < 0.

import { useState, useEffect, useCallback } from 'react';
import { Form, Button, Spinner, Table } from 'react-bootstrap';
import { JournalBookmark, DashLg, PlusLg } from 'react-bootstrap-icons';
import { useNotifications } from '../../../context/NotificationContext';
import PageHeader from '../../../components/PageHeader';
import LoadingSpinner from '../../../components/LoadingSpinner';
import EmptyState from '../../../components/EmptyState';
import { getTeachingCourses, saveScores, changeAbsences, getAbsenceLevel, PASS_GRADE } from '../../../services/courseService';
import '../progress.css';
import FilterField from '../../../components/FilterField';

// Text color of the absences counter, same levels as the student's Absences page.
const ABSENCE_COLORS = { ok: '', caution: 'pg-text--warning', last: 'pg-text--danger', eliminated: 'pg-text--danger' };

function MyCoursesPage() {
  const { showToast } = useNotifications();

  const [courses, setCourses] = useState(null); // null = still loading
  const [courseId, setCourseId] = useState(''); // the course shown
  // What the professor is typing: { enrollmentId: { Quizzes: '80', Midterm: '' } }
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  // Load the courses with their students when the page opens; show the first course.
  useEffect(() => {
    getTeachingCourses().then((list) => {
      setCourses(list);
      setCourseId(list[0] ? list[0].id : '');
    });
  }, []);

  // Reload after a change (the course chosen stays the same).
  const load = useCallback(async () => {
    setCourses(await getTeachingCourses());
  }, []);

  if (!courses) return <LoadingSpinner />;

  const course = courses.find((c) => c.id === courseId);

  // The value shown in a score field: the draft if the professor typed something, else the saved score.
  const fieldValue = (enrollment, name) => {
    const draft = drafts[enrollment.id];
    if (draft && draft[name] !== undefined) return draft[name];
    const line = enrollment.scores.find((s) => s.name === name);
    return line && line.score !== null ? String(line.score) : '';
  };

  const handleType = (enrollmentId, name, value) => {
    setDrafts((current) => ({ ...current, [enrollmentId]: { ...current[enrollmentId], [name]: value } }));
  };

  // Is there something to save on this row?
  const isDirty = (enrollment) => !!drafts[enrollment.id];

  const handleSave = async (enrollment, studentName) => {
    setSavingId(enrollment.id);
    try {
      // One line per component; '' = not graded yet (the server stores null).
      const scores = course.components.map((c) => ({ name: c.name, score: fieldValue(enrollment, c.name) }));
      await saveScores(enrollment.id, scores);
      showToast(`Scores saved for ${studentName}. The student was notified.`, 'success');
      setDrafts((current) => {
        const copy = { ...current };
        delete copy[enrollment.id];
        return copy;
      });
      await load();
    } catch (error) {
      showToast(error.message, 'danger');
    }
    setSavingId(null);
  };

  const handleAbsence = async (enrollment, change, studentName) => {
    try {
      await changeAbsences(enrollment.id, change);
      showToast(change === 1 ? `Absence recorded for ${studentName}.` : `Absence removed for ${studentName}.`, 'success');
      await load();
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  return (
    <>
      <PageHeader title="My courses" subtitle="Enter your students' scores and record their absences." />

      {courses.length === 0 && <EmptyState icon={JournalBookmark} title="No courses" message="You don't teach any course this semester." />}

      {course && (
        <>
          <div className="pg-course-head card-surface">
            <FilterField label="Course" htmlFor="prof-course">
              <Form.Select value={courseId} onChange={(e) => setCourseId(e.target.value)} id="prof-course">
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} – {c.name} ({c.students.length} {c.students.length === 1 ? 'student' : 'students'})
                  </option>
                ))}
              </Form.Select>
            </FilterField>
            <div className="pg-small">
              {course.components.map((c) => `${c.name} ${c.weight}%`).join(' · ')} · max {course.maxAbsences} absences
            </div>
          </div>

          {course.students.length === 0 && (
            <EmptyState icon={JournalBookmark} title="No students yet" message="Students appear here as soon as they sign up." />
          )}

          {course.students.length > 0 && (
            // responsive: on phones the table scrolls inside its box
            <Table responsive className="pg-table pg-grades card-surface">
              <thead>
                <tr>
                  <th>Student</th>
                  {course.components.map((c) => (
                    <th key={c.name} className="pg-num">
                      {c.name}
                      <div className="pg-small">{c.weight}%</div>
                    </th>
                  ))}
                  <th className="pg-num">Average</th>
                  <th className="pg-num">Absences</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {course.students.map((enrollment) => {
                  const name = `${enrollment.student.firstName} ${enrollment.student.lastName}`;
                  const level = getAbsenceLevel(enrollment);
                  return (
                    <tr key={enrollment.id}>
                      <td>
                        <div className="fw-semibold">{name}</div>
                        <div className="pg-small">{enrollment.student.email}</div>
                      </td>
                      {course.components.map((c) => (
                        <td key={c.name} className="pg-num">
                          <Form.Control
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            size="sm"
                            className="pg-score-input"
                            value={fieldValue(enrollment, c.name)}
                            onChange={(e) => handleType(enrollment.id, c.name, e.target.value)}
                            aria-label={`${c.name} of ${name}`}
                            placeholder="—"
                          />
                        </td>
                      ))}
                      <td className={`pg-num fw-semibold ${enrollment.average !== null && enrollment.average < PASS_GRADE ? 'pg-text--danger' : ''}`}>
                        {enrollment.average === null ? '—' : enrollment.average.toFixed(1)}
                      </td>
                      <td className="pg-num">
                        <div className="pg-absences">
                          <Button
                            size="sm"
                            variant="outline-secondary"
                            onClick={() => handleAbsence(enrollment, -1, name)}
                            disabled={enrollment.absences === 0}
                            aria-label={`Remove an absence for ${name}`}
                          >
                            <DashLg />
                          </Button>
                          <span className={`fw-semibold ${ABSENCE_COLORS[level]}`}>
                            {enrollment.absences}/{enrollment.maxAbsences}
                          </span>
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => handleAbsence(enrollment, 1, name)}
                            aria-label={`Record an absence for ${name}`}
                          >
                            <PlusLg />
                          </Button>
                        </div>
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant={isDirty(enrollment) ? 'primary' : 'outline-primary'}
                          onClick={() => handleSave(enrollment, name)}
                          disabled={!isDirty(enrollment) || savingId === enrollment.id}
                        >
                          {savingId === enrollment.id ? <Spinner size="sm" animation="border" /> : 'Save'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  );
}

export default MyCoursesPage;
