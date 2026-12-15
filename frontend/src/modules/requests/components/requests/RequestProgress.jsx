// RequestProgress.jsx
// The status of a request, easy to read at a glance:
//   - normal life:  ● Pending ── ● In progress ── ○ Ready ── ○ Collected
//                   (done steps filled, the current one highlighted, the next ones empty)
//   - rejected:     a red box with the admin's reason
//   - cancelled:    a grey line "You cancelled this request"
// Props:
//   request - the request ({ status, rejectReason, history })

import { CheckCircleFill, XCircleFill, SlashCircle } from 'react-bootstrap-icons';
import { REQUEST_STEPS } from '../../services/requestService';
import { formatDateTime } from '../../../../utils/dates';

const STEP_LABELS = {
  pending: 'Pending',
  in_progress: 'In progress',
  ready: 'Ready to collect',
  collected: 'Collected',
};

function RequestProgress({ request }) {
  if (request.status === 'rejected') {
    return (
      <div className="rq-progress-box rq-progress-box--rejected">
        <XCircleFill className="me-2" />
        <div>
          <strong>Rejected</strong>
          <div>Reason: {request.rejectReason}</div>
        </div>
      </div>
    );
  }
  if (request.status === 'cancelled') {
    return (
      <div className="rq-progress-box">
        <SlashCircle className="me-2" />
        This request was cancelled.
      </div>
    );
  }

  const currentIndex = REQUEST_STEPS.indexOf(request.status);
  // When each step happened (from the history), to show it under the step.
  const dateOf = (status) => {
    const step = request.history.find((h) => h.status === status);
    return step ? formatDateTime(step.date) : '';
  };

  return (
    <ol className="rq-steps" aria-label={`Status: ${STEP_LABELS[request.status]}`}>
      {REQUEST_STEPS.map((status, index) => {
        let state = 'todo'; // not reached yet
        if (index < currentIndex) state = 'done';
        if (index === currentIndex) state = 'current';
        return (
          <li key={status} className={`rq-steps__step rq-steps__step--${state}`}>
            <span className="rq-steps__dot">{state === 'done' && <CheckCircleFill />}</span>
            <span className="rq-steps__label">{STEP_LABELS[status]}</span>
            {state !== 'todo' && <span className="rq-steps__date">{dateOf(status)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export default RequestProgress;
