// NewsCard.jsx  (News)
// One news item, like a newspaper column: category + date, a serif title, the summary.
// The title opens the full article (/news/:id).
// Props:
//   news     - the news item
//   headingLevel - 2 or 3 (default 3): keeps the page's headings in order (h1 > h2 > h3)

import { Link } from 'react-router-dom';
import { categoryLabel } from '../constants';
import { formatNewsDate } from '../services/newsService';

function NewsCard({ news, headingLevel = 3 }) {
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
        <Heading className="news-card__title">
          <Link to={`/news/${news.id}`}>{news.title}</Link>
        </Heading>
        <p className="news-card__summary">{news.summary}</p>
      </div>
    </article>
  );
}

export default NewsCard;
