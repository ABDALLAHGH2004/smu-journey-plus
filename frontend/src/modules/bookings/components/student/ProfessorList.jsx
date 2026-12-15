// ProfessorList.jsx
// Student: list of professors with a search box and a "My courses' professors" switch.
// A card opens the professor's page (/professors/:id), where the student books a slot.
// Props:
//   professors - [{ id, firstName, lastName, department, office, myCourses: ['CS324', ...] }]

import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Form, InputGroup, Row, Col } from 'react-bootstrap';
import { Search, GeoAlt, PersonVideo3 } from 'react-bootstrap-icons';
import EmptyState from '../../../../components/EmptyState';
import FilterField from '../../../../components/FilterField';

function ProfessorList({ professors }) {
  const [search, setSearch] = useState('');
  const [myCoursesOnly, setMyCoursesOnly] = useState(false);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return professors
      .filter((p) => `${p.firstName} ${p.lastName}`.toLowerCase().includes(text))
      .filter((p) => !myCoursesOnly || p.myCourses.length > 0);
  }, [professors, search, myCoursesOnly]);

  return (
    <>
      <div className="bk-toolbar card-surface">
        <FilterField label="Professor" htmlFor="bk-prof-search" className="bk-toolbar__grow">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              id="bk-prof-search"
              placeholder="Search a professor…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </InputGroup>
        </FilterField>
        <Form.Check
          type="switch"
          id="my-courses-only"
          label="My courses' professors"
          checked={myCoursesOnly}
          onChange={(e) => setMyCoursesOnly(e.target.checked)}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={PersonVideo3} title="No professor found" message="Try another name." />
      ) : (
        <Row xs={1} md={2} xl={3} className="g-3">
          {visible.map((p) => (
            <Col key={p.id}>
              <Link to={`/professors/${p.id}`} className="bk-prof card-surface">
                <div className="bk-prof__avatar">{p.lastName.charAt(0)}</div>
                <div>
                  <div className="fw-semibold">
                    {p.firstName} {p.lastName}
                  </div>
                  <div className="small text-muted-custom">{p.department}</div>
                  {p.office && (
                    <div className="small text-muted-custom">
                      <GeoAlt /> Office {p.office}
                    </div>
                  )}
                  {p.myCourses.length > 0 && <div className="bk-prof__courses">{p.myCourses.join(' · ')}</div>}
                </div>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}

export default ProfessorList;
