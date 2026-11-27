// CourseList.jsx  (Module 4 – Academic Progress)
// A simple list of courses (code, name, credits) with something on the right
// (a grade, an average...). Used 3 times on the Degree progress page.
// Props:
//   courses    - [{ code, name, credits, ... }]
//   renderSide - function(course) -> what to show on the right (optional)
//   emptyText  - text when the list is empty

function CourseList({ courses, renderSide, emptyText = 'No courses.' }) {
  if (courses.length === 0) return <p className="pg-small mb-0">{emptyText}</p>;

  return (
    <div>
      {courses.map((course) => (
        <div key={course.code} className="pg-course-row">
          <div>
            <div className="fw-semibold">{course.code}</div>
            <div className="pg-small">
              {course.name} · {course.credits} credits
            </div>
          </div>
          {renderSide && <div className="pg-course-row__side">{renderSide(course)}</div>}
        </div>
      ))}
    </div>
  );
}

export default CourseList;
