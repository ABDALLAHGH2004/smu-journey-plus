// utils/text.js
// Small text helpers shared by the controllers.

// 'Dr. Sami Ben Ali' (a user document, or any object with firstName and lastName)
function fullName(user) {
  return `${user.firstName} ${user.lastName}`;
}

// Makes a text typed by the user safe inside a $regex search: ".*" is searched as ".*",
// it does not mean "anything".
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A text of the address (?search=...): '' if it is missing, cut to 100 characters.
// ?search[a]=b gives an object instead of a text: it is ignored.
function queryText(value) {
  return typeof value === 'string' ? value.trim().slice(0, 100) : '';
}

module.exports = { fullName, escapeRegex, queryText };
