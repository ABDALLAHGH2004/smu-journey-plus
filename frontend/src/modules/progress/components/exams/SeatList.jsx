// SeatList.jsx  (Module 4 – Exams)
// The seat plan of an exam: seat number, student, email. Only the admin and the professor of
// the course see it (the server checks).
// Props:
//   exam  - the exam (for the room and its capacity)
//   seats - [{ id, seat: '01', student: { firstName, lastName, email } }]

import { Table } from 'react-bootstrap';

function SeatList({ exam, seats }) {
  return (
    <section className="pg-panel card-surface">
      <h2 className="pg-section-title">
        Seats ({seats.length} of {exam.capacity})
      </h2>
      {seats.length === 0 && <p className="pg-small mb-0">No seats assigned yet.</p>}
      {seats.length > 0 && (
        <Table size="sm" className="pg-table">
          <thead>
            <tr>
              <th>Seat</th>
              <th>Student</th>
            </tr>
          </thead>
          <tbody>
            {seats.map((s) => (
              <tr key={s.id}>
                <td className="fw-semibold">{s.seat}</td>
                <td>
                  {s.student.lastName} {s.student.firstName}
                  <div className="pg-small">{s.student.email}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  );
}

export default SeatList;
