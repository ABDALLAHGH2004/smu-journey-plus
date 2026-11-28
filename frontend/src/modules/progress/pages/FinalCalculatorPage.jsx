// FinalCalculatorPage.jsx  (Module 4 – Academic Progress)
// Pick a course -> its grade components, my scores, current average,
// then the score needed on the final to pass (45) AND for full credit (50), "Aim higher" and "What if".
// Below: one card per course, sorted from the most at risk.
// The math is in services/calculator.js (see the formula and examples there).

import { useState, useEffect, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Calculator } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import LoadingSpinner from '../../../components/LoadingSpinner';
import EmptyState from '../../../components/EmptyState';
import { PASS_GRADE, FULL_CREDIT_GRADE } from '../../../services/courseService';
import { getCalculatorData } from '../services/progressService';
import GradeBreakdown from '../components/calculator/GradeBreakdown';
import RequiredResult from '../components/calculator/RequiredResult';
import AimHigher from '../components/calculator/AimHigher';
import WhatIf from '../components/calculator/WhatIf';
import CourseRiskCard from '../components/calculator/CourseRiskCard';
import '../progress.css';
import FilterField from '../../../components/FilterField';

function FinalCalculatorPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState(null); // null = still loading
  const [selectedId, setSelectedId] = useState('');
  // useRef: points to the details panel, so we can scroll to it (no re-render needed).
  const detailsRef = useRef(null);

  useEffect(() => {
    getCalculatorData().then((list) => {
      setCourses(list);
      // Start with the most at-risk course (the list is sorted, so it's the first one).
      if (list.length > 0) setSelectedId(list[0].id);
    });
  }, [user.id]);

  // Clicking a card in the overview: select the course and scroll up to its details.
  const handleSelectFromOverview = (courseId) => {
    setSelectedId(courseId);
    detailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const header = (
    <PageHeader
      title="Final exam calculator"
      subtitle={`Find the score you need on the final exam. Pass: ${PASS_GRADE}/100 · Full credit: ${FULL_CREDIT_GRADE}/100.`}
    />
  );

  if (!courses) {
    return (
      <>
        {header}
        <LoadingSpinner />
      </>
    );
  }
  if (courses.length === 0) {
    return (
      <>
        {header}
        <EmptyState icon={Calculator} title="No courses this semester" />
      </>
    );
  }

  const course = courses.find((c) => c.id === selectedId) || courses[0];

  return (
    <>
      {header}

      {/* ---------- Selected course ---------- */}
      <div ref={detailsRef} className="pg-panel card-surface">
        <div className="pg-course-head">
          <FilterField label="Course" htmlFor="calc-course">
            <Form.Select value={course.id} onChange={(e) => setSelectedId(e.target.value)} id="calc-course">
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} – {c.name}
                </option>
              ))}
            </Form.Select>
          </FilterField>
          <span className="pg-small">
            {course.professor} · {course.credits} credits
          </span>
        </div>

        <GradeBreakdown course={course} />

        {/* No grade yet: nothing to calculate (missing scores would count as 0). */}
        {!course.graded && (
          <div className="pg-result">
            <strong>No grade yet in {course.code}.</strong>
            <div className="pg-small">
              As soon as {course.professor || 'your professor'} enters your first grade, this page shows the score
              you need on the final to pass ({PASS_GRADE}) and to get full credit ({FULL_CREDIT_GRADE}).
            </div>
          </div>
        )}

        {course.graded && (
          <>
            <RequiredResult course={course} />

            <Row xs={1} md={2} className="g-4">
              <Col>
                <h2 className="pg-section-title mt-0">Aim higher</h2>
                <AimHigher course={course} />
              </Col>
              <Col>
                <h2 className="pg-section-title mt-0">What if</h2>
                {/* key: a new course = a new, empty WhatIf */}
                <WhatIf key={course.id} course={course} />
              </Col>
            </Row>
          </>
        )}
      </div>

      {/* ---------- Overview of all courses ---------- */}
      <h2 className="pg-section-title">All my courses (most at risk first, not graded yet last)</h2>
      <Row xs={1} sm={2} xl={3} className="g-3">
        {courses.map((c) => (
          <Col key={c.id}>
            <CourseRiskCard course={c} selected={c.id === course.id} onSelect={handleSelectFromOverview} />
          </Col>
        ))}
      </Row>
    </>
  );
}

export default FinalCalculatorPage;
