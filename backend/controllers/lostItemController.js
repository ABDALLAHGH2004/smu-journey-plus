// controllers/lostItemController.js  (Module 1 – Lost & Found)
// List, post, edit, mark returned and delete lost / found items.
// The form is sent as multipart/form-data (because of the photo): every field in req.body
// is TEXT, and the photo (if any) is described by req.file (see middleware/upload.js).

const LostItem = require('../models/LostItem');
const User = require('../models/User');
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { fullName, escapeRegex, queryText } = require('../utils/text');
const { removeUpload } = require('../utils/files');
const { DATE_PATTERN, todayString } = require('../utils/time');

// The user fields sent with an item (never the whole user).
const PERSON_FIELDS = 'firstName lastName email role';

// Load an item with the people it refers to (poster, finder, who got it back).
// populate() replaces each id by the user's document.
function withPeople(query) {
  return query
    .populate('postedBy', PERSON_FIELDS)
    .populate('foundBy', PERSON_FIELDS)
    .populate('returnedTo', PERSON_FIELDS);
}

// Turns what the user typed in "Who found it?" / "Who got it back?" into
// { user, name }: a MedTech email of an existing account -> that user,
// anything else -> kept as a plain name.
async function resolvePerson(text) {
  const value = (text || '').trim();
  if (value.toLowerCase().endsWith('@medtech.tn')) {
    const user = await User.findOne({ email: value.toLowerCase() });
    if (user) return { user: user._id, name: '' };
  }
  return { user: null, name: value };
}

// Find an item by id or stop with 404.
async function findItemOr404(id) {
  const item = await LostItem.findById(id);
  if (!item) throw httpError(404, 'Item not found.');
  return item;
}

// Same rules for a new post and an edit. data = the text fields of the form.
function checkFields(data) {
  if (data.date !== undefined) {
    if (!DATE_PATTERN.test(data.date)) throw httpError(400, 'Date is required.');
    // 'YYYY-MM-DD' strings can be compared directly.
    if (data.date > todayString()) throw httpError(400, 'The date cannot be in the future.');
  }
}

// Sets foundBy / foundByName from the form for a FOUND post.
// finder empty -> the poster found it (the default). Otherwise a user (email) or a name.
async function applyFinder(item, finderText, posterId) {
  if (item.type !== 'found') {
    // A lost item has no finder until it's returned.
    item.foundBy = null;
    item.foundByName = '';
    return;
  }
  if (!finderText || !finderText.trim()) {
    item.foundBy = posterId;
    item.foundByName = '';
    return;
  }
  const person = await resolvePerson(finderText);
  item.foundBy = person.user;
  item.foundByName = person.name;
}

// The search of the board, in the title and the description, ignoring case.
// 1. The TEXT INDEX of the model ($text): fast, whole words. Each word is put between quotes,
//    so "black bag" means black AND bag (without the quotes MongoDB finds black OR bag).
// 2. Nothing found? The user may have typed the beginning of a word ("backp"), which a text
//    index can't find: we look for that piece of text with a regular expression (slower).
// Returns the filter to use: the other filters + the search.
async function addSearch(filter, search) {
  const words = search.replace(/["\\]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return filter;

  const byWords = { ...filter, $text: { $search: words.map((word) => `"${word}"`).join(' ') } };
  if (await LostItem.exists(byWords)) return byWords;

  const contains = { $regex: escapeRegex(search), $options: 'i' }; // 'i' = ignore case
  return { ...filter, $or: [{ title: contains }, { description: contains }] };
}

// GET /api/lost-items?type=lost&category=keys&place=Library&search=black&mine=true&page=2
// Every filter is optional. Open items first, then returned; newest first inside each group.
async function listItems(req, res) {
  const filter = {};
  if (req.query.type === 'lost' || req.query.type === 'found') filter.type = req.query.type;
  if (req.query.category) filter.category = queryText(req.query.category);
  if (req.query.place) filter.place = queryText(req.query.place);
  if (req.query.mine === 'true') filter.postedBy = req.user._id;

  const search = queryText(req.query.search);
  const query = search ? await addSearch(filter, search) : filter;

  // status: 1 -> 'open' before 'returned' (alphabetical), createdAt: -1 -> newest first
  res.json(await paginate(req, LostItem, query, (q) => withPeople(q.sort({ status: 1, createdAt: -1 }))));
}

// GET /api/lost-items/:id   one item, with the people
async function getItem(req, res) {
  const item = await withPeople(LostItem.findById(req.params.id));
  if (!item) throw httpError(404, 'This item no longer exists.');
  res.json({ item });
}

// POST /api/lost-items   (multipart: type, title, description, category, place, date, finder, photo)
async function createItem(req, res) {
  try {
    checkFields(req.body);
    const item = new LostItem({
      type: req.body.type,
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      place: req.body.place,
      date: req.body.date,
      photoUrl: req.file ? `/uploads/${req.file.filename}` : '',
      postedBy: req.user._id,
    });
    await applyFinder(item, req.body.finder, req.user._id);
    await item.save(); // runs the model's validation (required fields, enums...)

    res.status(201).json({ item: await withPeople(LostItem.findById(item._id)) });
  } catch (error) {
    // The post was refused: delete the photo multer already saved, then pass the error on.
    if (req.file) removeUpload(`/uploads/${req.file.filename}`);
    throw error;
  }
}

// PATCH /api/lost-items/:id   (multipart, only the poster, only while the item is open)
// removePhoto=true removes the photo; a new "photo" file replaces it.
async function updateItem(req, res) {
  try {
    const item = await findItemOr404(req.params.id);
    if (!item.postedBy.equals(req.user._id)) throw httpError(403, 'You can only edit your own posts.');
    if (item.status !== 'open') throw httpError(400, 'A returned item cannot be edited.');
    checkFields(req.body);

    // Copy only the fields that were sent.
    for (const field of ['type', 'title', 'description', 'category', 'place', 'date']) {
      if (req.body[field] !== undefined) item[field] = req.body[field];
    }

    // Photo: replaced, removed, or unchanged. The old file is deleted from the disk.
    if (req.file) {
      removeUpload(item.photoUrl);
      item.photoUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.removePhoto === 'true') {
      removeUpload(item.photoUrl);
      item.photoUrl = '';
    }

    await applyFinder(item, req.body.finder, item.postedBy);
    await item.save();
    res.json({ item: await withPeople(LostItem.findById(item._id)) });
  } catch (error) {
    if (req.file) removeUpload(`/uploads/${req.file.filename}`);
    throw error;
  }
}

// PATCH /api/lost-items/:id/return   (JSON, only the poster)
//   LOST item  -> body { finder }      who found it (name or MedTech email). Returned to the poster.
//   FOUND item -> body { returnedTo }  who got it back (name or MedTech email). Finder already known.
async function markReturned(req, res) {
  const item = await findItemOr404(req.params.id);
  if (!item.postedBy.equals(req.user._id)) throw httpError(403, 'You can only update your own posts.');
  if (item.status === 'returned') throw httpError(400, 'This item is already marked as returned.');

  if (item.type === 'lost') {
    if (!req.body.finder || !req.body.finder.trim()) throw httpError(400, 'Please tell us who found it.');
    const finder = await resolvePerson(req.body.finder);
    item.foundBy = finder.user;
    item.foundByName = finder.name;
    item.returnedTo = item.postedBy; // the person who lost it got it back
    item.returnedToName = '';
  } else {
    if (!req.body.returnedTo || !req.body.returnedTo.trim()) {
      throw httpError(400, 'Please tell us who got it back.');
    }
    const owner = await resolvePerson(req.body.returnedTo);
    item.returnedTo = owner.user;
    item.returnedToName = owner.name;
  }

  item.status = 'returned';
  item.returnedAt = new Date();
  await item.save();

  const posterName = fullName(req.user);
  const link = `/lost-found/${item.id}`; // the bell opens this exact item
  // Tell the other person when they have an account (and it's not the poster themself).
  if (item.type === 'lost' && item.foundBy && !item.foundBy.equals(item.postedBy)) {
    await notify(item.foundBy, 'Thank you!', `${posterName} got "${item.title}" back and recorded you as the finder.`, link);
  }
  if (item.type === 'found' && item.returnedTo && !item.returnedTo.equals(item.postedBy)) {
    await notify(item.returnedTo, 'Item returned', `${posterName} recorded that you got "${item.title}" back.`, link);
  }

  res.json({ item: await withPeople(LostItem.findById(item._id)) });
}

// DELETE /api/lost-items/:id   (the poster, or an admin)
// When an admin removes someone else's post, the poster is notified.
async function deleteItem(req, res) {
  const item = await findItemOr404(req.params.id);
  const isOwner = item.postedBy.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw httpError(403, 'You can only delete your own posts.');

  await item.deleteOne();
  removeUpload(item.photoUrl);

  if (!isOwner) {
    await notify(item.postedBy, 'Post removed', `Your post "${item.title}" was removed by an administrator.`, '/lost-found');
  }
  res.json({ message: 'Item deleted.' });
}

module.exports = { listItems, getItem, createItem, updateItem, markReturned, deleteItem };
