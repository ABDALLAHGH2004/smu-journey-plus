// NewsPreview.jsx
// "Campus news" card of the dashboards: the latest news + a "See all" link to /news.
// On phones the cards scroll sideways (see dashboard.css).
// Props:
//   news - the news to show (newsService.getLatestNews)
//   wide - true when the card takes the full width (3 news per row instead of 2)

import { Link } from 'react-router-dom';
import NewsCard from '../../modules/news/components/NewsCard';
import '../../modules/news/news.css';

function NewsPreview({ news, wide = false }) {
  return (
    // h-100 (same height as the card next to it) only when it shares a row
    <section className={`card-surface card-surface--lg ${wide ? '' : 'h-100'}`}>
      <div className="card-title-row">
        <h3>Campus news</h3>
        <Link to="/news" className="card-link">
          See all →
        </Link>
      </div>
      {news.length === 0 ? (
        <p className="text-muted-custom mb-0">No news yet.</p>
      ) : (
        <div className={`dash-news ${wide ? 'dash-news--wide' : ''}`}>
          {news.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default NewsPreview;
