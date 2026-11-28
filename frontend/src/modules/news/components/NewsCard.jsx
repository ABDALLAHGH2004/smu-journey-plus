// NewsCard.jsx  (News)
// One news item, like a newspaper column: category + date, a serif title, the summary.
// Props:
//   news     - the news item
//   onDelete - (optional) shows a Delete button; only passed for the admin
//   headingLevel - 2 or 3 (default 3): keeps the page's headings in order (h1 > h2 > h3)

import { Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import { categoryLabel } from '../constants';
import { formatNewsDate } from '../services/newsService';

function NewsCard({ news, onDelete, headingLevel = 3 }) {
  // h2 on the News page (right under the page title), h3 inside a dashboard section
  const Heading = `h${headingLevel}`;

  return (
    <article className={`news-card news-card--${news.category}`}>
      <div className="news-card__body">
        {/* Category + date on one line, like the head of a newspaper column */}
        <div className="news-card__meta">
          <span className="news-card__tag">{categoryLabel(news.category)}</span>
          <span className="news-card__date">{formatNewsDate(news)}</span>
        </div>
        <Heading className="news-card__title">{news.title}</Heading>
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
