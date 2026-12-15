// ItemCard.jsx
// One item in the Lost & Found grid. The whole card is a link to the item's page (/lost-found/:id).
// Props:
//   item - the item to show

import { Link } from 'react-router-dom';
import { Image, GeoAlt, Calendar3, PersonCheck } from 'react-bootstrap-icons';
import StatusBadge from '../../../components/StatusBadge';
import { getCategoryLabel } from '../constants';
import { formatDate } from '../../../utils/dates';

function ItemCard({ item }) {
  return (
    // A <Link> (not a <div> with onClick): it works with the keyboard, and can be opened in a new tab.
    // Returned items get an extra class that makes them look dimmed.
    <Link
      to={`/lost-found/${item.id}`}
      className={`lf-card card-surface ${item.status === 'returned' ? 'lf-card--returned' : ''}`}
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
    </Link>
  );
}

export default ItemCard;
