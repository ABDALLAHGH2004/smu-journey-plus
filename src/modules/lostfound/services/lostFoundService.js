// lostFoundService.js  (Module 1 – Lost & Found + Admin)
// All Lost & Found data goes through here. Pages never use localStorage directly.
// Every function is async (returns a Promise) like a real API. Later, only the inside
// of these functions changes (fetch('/api/lost-items') ...), not the pages.
//
// Item shape:
// { id, type: 'lost' | 'found', title, description, category, place, date ('YYYY-MM-DD'),
//   photo (base64 text for uploads, a path like '/sample-items/keys.jpg' for seed items, or null), postedBy (user id), status: 'open' | 'returned',
//   createdAt (ISO date-time), returnedAt (ISO date-time, only when returned) }

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';

const COLLECTION = 'lostItems';

// Save the whole list. localStorage is small (about 5 MB), so a few big photos can fill it:
// in that case the browser throws an error and we replace it with a clear message.
function saveItems(items) {
  try {
    writeCollection(COLLECTION, items);
  } catch {
    throw new Error('Storage is full. Try a smaller photo or delete old posts.');
  }
}

// All items: open items first, returned items last. Inside each group, newest post first.
export async function getItems() {
  await fakeDelay();
  return readCollection(COLLECTION).sort((a, b) => {
    // Different status: the open one goes first.
    if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
    // Same status: the newest post goes first.
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

// itemData: { type, title, description, category, place, date, photo }
export async function createItem(itemData, userId) {
  await fakeDelay();
  const item = {
    ...itemData,
    id: generateId('item'),
    postedBy: userId,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  saveItems([...readCollection(COLLECTION), item]);
  return item;
}

// changes: only the fields to change, e.g. { title: 'New title' }
export async function updateItem(id, changes) {
  await fakeDelay();
  const items = readCollection(COLLECTION).map((item) => (item.id === id ? { ...item, ...changes } : item));
  saveItems(items);
  return items.find((item) => item.id === id);
}

// The owner found / gave back the item. returnedAt is used for "returned this month".
export async function markReturned(id) {
  return updateItem(id, { status: 'returned', returnedAt: new Date().toISOString() });
}

export async function deleteItem(id) {
  await fakeDelay();
  saveItems(readCollection(COLLECTION).filter((item) => item.id !== id));
}
