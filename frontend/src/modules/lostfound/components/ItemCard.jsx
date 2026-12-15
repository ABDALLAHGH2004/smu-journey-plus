// ItemCard.jsx
// One item in the Lost & Found grid. Clicking the card opens the details.
// Props:
//   item    - the item to show
//   onClick - called when the card is clicked

import { Image, GeoAlt, Calendar3, PersonCheck } from 'react-bootstrap-icons';
import StatusBadge from '../../../components/StatusBadge';
import { getCategoryLabel, formatDate } from '../constants';

function ItemCard({ item, onClick }) {
  return (
    // A <button> (not a <div>) so it also works with the keyboard (Tab + Enter).
    // Returned items get an extra class that makes them look dimmed.
    <button
      type="button"
      className={`lf-card card-surface ${item.status === 'returned' ? 'lf-card--returned' : ''}`}
      onClick={onClick}
    >
      <div className="lf-card__photo">
        {item.photo ? (
          <img src={item.photo} alt={item.title} />
        ) : (
          <Image size={36} className="text-muted-custom" />
        )}
        {/* solid pills (lost / found, returned) on top of the photo */}
        <div className="lf-card__badges">
          <StatusBadge status={item.type} boxed />
          {item.status === 'returned' && <StatusBadge status="returned" boxed />}
        </div>
      </div>

      <div className="lf-card__body">
        <div className="lf-card__category">{getCategoryLabel(item.category)}</div>
        <h2 className="lf-card__title">{item.title}</h2>
        <div className="lf-card__meta">
          <span>
            <GeoAlt /> {item.place}
          </span>
          <span>
            <Calendar3 /> {formatDate(item.date)}
          </span>
        </div>
        {/* Who found it: known for a found post, and for a lost post once it's returned */}
        {item.finderName && (
          <div className="lf-card__finder">
            <PersonCheck /> Found by {item.finderName}
          </div>
        )}
      </div>
    </button>
  );
}

export default ItemCard;
