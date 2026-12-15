// controllers/lostItemController.js  (Module 1 – Lost & Found)
// List, post, edit, mark returned and delete lost / found items.
// The form is sent as multipart/form-data (because of the photo): every field in req.body
// is TEXT, and the photo (if any) is described by req.file (see middleware/upload.js).

const LostItem = require('../models/LostItem');
const User = require('../models/User');
const { notify } = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { fullName, escapeRegex, queryText } = require('../utils/text');
const { removeUpload } = require('../utils/files');
const { todayString } = require('../utils/time');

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
async function resolvePerson(value) {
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

// 'YYYY-MM-DD' texts can be compared directly. (validate() already checked that the day exists.)
function checkNotFuture(date) {
  if (date && date > todayString()) throw httpError(400, 'The date cannot be in the future.');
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
  if (!finderText) {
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
// If anything is refused, middleware/errorHandler.js deletes the photo multer saved.
async function createItem(req, res) {
  const { finder, removePhoto, ...fields } = req.body; // fields = what is stored as it is
  checkNotFuture(fields.date);
  const item = new LostItem({
    ...fields,
    photoUrl: req.file ? `/uploads/${req.file.filename}` : '',
    postedBy: req.user._id,
  });
  await applyFinder(item, finder, req.user._id);
  await item.save();
  res.status(201).json({ item: await withPeople(LostItem.findById(item._id)) });
}

// PATCH /api/lost-items/:id   (only the poster, only while the item is open)   one URL, two uses:
//   body { status: 'returned', finder or returnedTo }   -> the item is back with its owner
//   multipart { title, place, photo, removePhoto... }   -> edit the post
async function updateItem(req, res) {
  const item = await findItemOr404(req.params.id);
  if (!item.postedBy.equals(req.user._id)) throw httpError(403, 'You can only change your own posts.');
  if (item.status !== 'open') throw httpError(409, 'This item is already marked as returned.');

  if (req.body.status) await markReturned(item, req.body, req.user);
  else await editItem(item, req.body, req.file);
  res.json({ item: await withPeople(LostItem.findById(item._id)) });
}

// Only the fields that were sent are changed. removePhoto=true removes the photo; a new file replaces it.
async function editItem(item, { finder, removePhoto, status, returnedTo, ...fields }, file) {
  checkNotFuture(fields.date);
  const oldPhoto = item.photoUrl;
  item.set(fields);
  if (file) item.photoUrl = `/uploads/${file.filename}`;
  else if (removePhoto === 'true') item.photoUrl = '';

  // The finder depends on the type: look at it again when one of the two was sent.
  if (finder !== undefined || fields.type) await applyFinder(item, finder, item.postedBy);
  await item.save();
  if (item.photoUrl !== oldPhoto) removeUpload(oldPhoto); // after the save: never lose the old photo for nothing
}

//   LOST item  -> { finder }      who found it (name or MedTech email). Returned to the poster.
//   FOUND item -> { returnedTo }  who got it back (name or MedTech email). Finder already known.
async function markReturned(item, body, poster) {
  if (item.type === 'lost') {
    if (!body.finder) throw httpError(400, 'Please tell us who found it.');
    const finder = await resolvePerson(body.finder);
    item.foundBy = finder.user;
    item.foundByName = finder.name;
    item.returnedTo = item.postedBy; // the person who lost it got it back
    item.returnedToName = '';
  } else {
    if (!body.returnedTo) throw httpError(400, 'Please tell us who got it back.');
    const owner = await resolvePerson(body.returnedTo);
    item.returnedTo = owner.user;
    item.returnedToName = owner.name;
  }

  item.status = 'returned';
  item.returnedAt = new Date();
  await item.save();

  const posterName = fullName(poster);
  const link = `/lost-found/${item.id}`; // the bell opens this exact item
  // Tell the other person when they have an account (and it's not the poster themself).
  if (item.type === 'lost' && item.foundBy && !item.foundBy.equals(item.postedBy)) {
    await notify(item.foundBy, 'Thank you!', `${posterName} got "${item.title}" back and recorded you as the finder.`, link);
  }
  if (item.type === 'found' && item.returnedTo && !item.returnedTo.equals(item.postedBy)) {
    await notify(item.returnedTo, 'Item returned', `${posterName} recorded that you got "${item.title}" back.`, link);
  }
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

module.exports = { listItems, getItem, createItem, updateItem, deleteItem };
