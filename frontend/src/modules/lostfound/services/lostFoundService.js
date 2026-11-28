// lostFoundService.js  (Module 1 – Lost & Found + Admin)
// All Lost & Found data goes through here, to the API (backend/controllers/lostItemController.js).
// Pages never call fetch() themselves.
//
// The API sends the people as objects ({ id, firstName, lastName, email }). We turn each item
// into the shape the pages use:
// { id, type, title, description, category, place, date, status, createdAt, returnedAt,
//   photo        - '/uploads/....jpg' or null
//   postedBy     - id of the poster (to know if I'm the owner)
//   poster       - { firstName, lastName, email } of the poster
//   finderName   - who found it: 'Amira Trabelsi' or a typed name ('' if unknown yet)
//   returnedToName - who got it back ('' until it's returned) }

import { api } from '../../../services/api';
import { fullName } from '../../../services/userService';

// One API item -> one page item.
function toItem(item) {
  return {
    ...item,
    photo: item.photoUrl || null,
    postedBy: item.postedBy ? item.postedBy.id : null, // null if the poster's account was deleted
    poster: item.postedBy,
    finderName: item.foundBy ? fullName(item.foundBy) : item.foundByName,
    finderIsPoster: !!item.foundBy && !!item.postedBy && item.foundBy.id === item.postedBy.id,
    returnedToName: item.returnedTo ? fullName(item.returnedTo) : item.returnedToName,
  };
}

// The form is sent as FormData because it can contain a photo (a file can't go in JSON).
// fields: { type, title, ..., photoFile (a File or null), removePhoto (true/false) }
function toFormData(fields) {
  const form = new FormData();
  ['type', 'title', 'description', 'category', 'place', 'date', 'finder'].forEach((name) => {
    if (fields[name] !== undefined) form.append(name, fields[name]);
  });
  if (fields.photoFile) form.append('photo', fields.photoFile); // the server saves it in uploads/
  if (fields.removePhoto) form.append('removePhoto', 'true');
  return form;
}

// filters (all optional): { type: 'all' | 'lost' | 'found', category, place, search, mineOnly }
// The SERVER filters and sorts (open first, newest first).
export async function getItems(filters = {}) {
  // URLSearchParams builds "type=lost&search=black%20bag" (with the right escaping).
  const params = new URLSearchParams();
  if (filters.type && filters.type !== 'all') params.append('type', filters.type);
  if (filters.category) params.append('category', filters.category);
  if (filters.place) params.append('place', filters.place);
  if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
  if (filters.mineOnly) params.append('mine', 'true');

  const query = params.toString();
  const { items } = await api.get(`/lost-items${query ? '?' + query : ''}`);
  return items.map(toItem);
}

// itemData: { type, title, description, category, place, date, finder, photoFile }
export async function createItem(itemData) {
  const { item } = await api.post('/lost-items', toFormData(itemData));
  return toItem(item);
}

// changes: the form fields, plus photoFile (new photo) or removePhoto: true
export async function updateItem(id, changes) {
  const { item } = await api.patch(`/lost-items/${id}`, toFormData(changes));
  return toItem(item);
}

// LOST item:  { finder }      who found it (a name or a @medtech.tn email)
// FOUND item: { returnedTo }  who got it back
export async function markReturned(id, people) {
  const { item } = await api.patch(`/lost-items/${id}/return`, people);
  return toItem(item);
}

// The poster or an admin. When an admin deletes it, the SERVER notifies the poster.
export async function deleteItem(id) {
  await api.del(`/lost-items/${id}`);
}

// Admin dashboard numbers, counted by MongoDB.
// -> { students, professors, admins, openLost, openFound, returnedThisMonth, itemsPerCategory }
export async function getAdminStats() {
  return api.get('/admin/stats');
}
