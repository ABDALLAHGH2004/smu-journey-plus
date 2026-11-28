// NewsCard.jsx  (News)
// One news item: a colored top with the category tag, then date, title and summary.
// Props:
//   news     - the news item
//   onDelete - (optional) shows a Delete button; only passed for the admin

import { Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import { categoryLabel } from '../constants';
import { formatNewsDate } from '../services/newsService';

function NewsCard({ news, onDelete }) {
  return (
    <article className={`news-card news-card--${news.category}`}>
      {/* Colored block: the color depends on the category (news.css) */}
      <div className="news-card__cover">
        <span className="news-card__tag">{categoryLabel(news.category)}</span>
      </div>
      <div className="news-card__body">
        <div className="news-card__date">{formatNewsDate(news)}</div>
        <h3 className="news-card__title">{news.title}</h3>
        <p className="news-card__summary">{news.summary}</p>
        {/* The full text, folded: <details> opens and closes without any JavaScript */}
        {news.body && (
          <details className="news-card__more">
            <summary>Read more</summary>
            <p>{news.body}</p>
          </details>
        )}
        {onDelete && (
          <Button variant="outline-danger" size="sm" className="mt-auto align-self-start" onClick={() => onDelete(news)}>
            <Trash /> Delete
          </Button>
        )}
      </div>
    </article>
  );
}

export default NewsCard;
