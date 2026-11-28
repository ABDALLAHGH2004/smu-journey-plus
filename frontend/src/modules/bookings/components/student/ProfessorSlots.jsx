// ProfessorSlots.jsx
// Student: the free slots of one professor for the next 2 weeks, grouped by day.
// The slots come from getFreeSlots() (calculated by the service, never stored).
// Props:
//   professor  - the professor
//   refreshKey - a number; when it changes, the slots are loaded again (after a booking)
//   onBook     - onBook(slot) when a free slot is clicked ({ date, start, end })
//   onBack     - back to the list of professors

import { useState, useEffect } from 'react';
import { Button } from 'react-bootstrap';
import { ArrowLeft, CalendarX, GeoAlt } from 'react-bootstrap-icons';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getFreeSlots, RULES } from '../../services/bookingService';
import { formatDay } from '../../utils/dates';

function ProfessorSlots({ professor, refreshKey, onBook, onBack }) {
  const [days, setDays] = useState(null); // null = loading

  useEffect(() => {
    getFreeSlots(professor.id).then(setDays);
  }, [professor.id, refreshKey]);

  return (
    <>
      <Button variant="link" className="px-0 mb-2" onClick={onBack}>
        <ArrowLeft className="me-1" /> All professors
      </Button>

      <div className="card-surface mb-3">
        <h2 className="bk-slots__name">
          {professor.firstName} {professor.lastName}
        </h2>
        <div className="text-muted-custom small">
          {professor.department}
          {professor.office && (
            <>
              {' · '}
              <GeoAlt /> Office {professor.office}
            </>
          )}
        </div>
        <div className="text-muted-custom small mt-1">
          Free 15-minute slots for the next {RULES.DAYS_AHEAD} days. Bookings close {RULES.MIN_HOURS_BEFORE} hours
          before.
        </div>
      </div>

      {days === null && <LoadingSpinner />}

      {days !== null && days.length === 0 && (
        <EmptyState
          icon={CalendarX}
          title="No free slots"
          message="This professor has no free office hours in the next 2 weeks."
        />
      )}

      {days !== null &&
        days.map((day) => (
          <div key={day.date} className="bk-day card-surface">
            <div className="bk-day__title">{formatDay(day.date)}</div>
            <div className="bk-slots">
              {day.slots.map((slot) => (
                <Button
                  key={slot.start}
                  variant="outline-primary"
                  size="sm"
                  onClick={() => onBook({ date: day.date, ...slot })}
                >
                  {slot.start}
                </Button>
              ))}
            </div>
          </div>
        ))}
    </>
  );
}

export default ProfessorSlots;
