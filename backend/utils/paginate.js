// utils/paginate.js
// Sends a long list page by page: the database and the network only carry what the screen shows.
//
//   GET /api/requests?page=2&limit=10   ->   { items: [...], page: 2, pages: 5, total: 43 }
//
// Usage in a controller:
//   const result = await paginate(req, News, {}, (query) => query.sort({ date: -1 }));
//   res.json(result);

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100; // ?limit=1000000 must not be able to load the whole collection

// 'abc' -> 1, '-3' -> 1, '2' -> 2
const toPositive = (text, fallback) => Math.max(1, Math.floor(Number(text)) || fallback);

// req:    the request (for ?page and ?limit)
// filter: which documents (the same object as in Model.find)
// build:  adds the sort and the populate to the query
async function paginate(req, Model, filter, build) {
  const limit = Math.min(toPositive(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);

  const total = await Model.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / limit)); // 43 items, 10 per page -> 5 pages
  // Page 7 of 5 (the last item of the last page was just deleted): show the last page.
  const page = Math.min(toPositive(req.query.page, 1), pages);

  // skip() jumps over the previous pages, limit() takes one page.
  const items = await build(Model.find(filter))
    .skip((page - 1) * limit)
    .limit(limit);

  return { items, page, pages, total };
}

module.exports = paginate;
