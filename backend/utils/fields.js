// utils/fields.js
// The rules used by middleware/validate.js. Each function below builds a rule; a rule receives the
// value sent by the browser and either returns the clean value or stops with a 400 and a message.
//
//   text({ required: 'Title is required.', max: 80, label: 'Title' })
//
// "required" is the message shown when the value is missing. Without it the field is optional:
// a missing value stays undefined ("not sent"), so a PATCH only changes the fields it contains.

const mongoose = require('mongoose');
const httpError = require('./httpError');
const { isRealDate, TIME_PATTERN } = require('./time');

// Common start of every rule. true = the value is missing and that is allowed.
function isMissing(value, required) {
  if (value !== undefined && value !== null && value !== '') return false;
  if (required) throw httpError(400, required);
  return true;
}

// A text: spaces around it removed, at most "max" characters.
function text({ required, max, label }) {
  return (value) => {
    if (value === undefined || value === null) {
      isMissing(value, required);
      return undefined;
    }
    // A number or an object where a text is expected would crash later on .trim().
    if (typeof value !== 'string') throw httpError(400, `${label} must be a text.`);
    const clean = value.trim();
    isMissing(clean, required);
    if (clean.length > max) throw httpError(400, `${label}: ${max} characters at most.`);
    return clean; // '' is kept: the user emptied an optional field
  };
}

// One value of a list: oneOf(['lost', 'found'], { message: 'Choose lost or found.' })
function oneOf(values, { message, optional = false }) {
  return (value) => {
    if (isMissing(value, optional ? null : message)) return undefined;
    if (!values.includes(value)) throw httpError(400, message);
    return value;
  };
}

// A whole number between min and max. Forms send texts: '3' becomes 3.
function integer({ min, max, message, optional = false }) {
  return (value) => {
    if (isMissing(value, optional ? null : message)) return undefined;
    const number = Number(value);
    if (!Number.isInteger(number) || number < min || number > max) throw httpError(400, message);
    return number;
  };
}

// A day that really exists, 'YYYY-MM-DD' (2099-99-99 and 2026-02-30 are refused).
function date({ message, optional = false }) {
  return (value) => {
    if (isMissing(value, optional ? null : message)) return value === '' ? '' : undefined;
    if (!isRealDate(value)) throw httpError(400, message);
    return value;
  };
}

// A time, 'HH:MM'.
function time({ message, optional = false }) {
  return (value) => {
    if (isMissing(value, optional ? null : message)) return undefined;
    if (typeof value !== 'string' || !TIME_PATTERN.test(value)) throw httpError(400, message);
    return value;
  };
}

// The id of another document (a room, a course, a professor).
function id({ message, optional = false }) {
  return (value) => {
    if (isMissing(value, optional ? null : message)) return undefined;
    if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) throw httpError(400, message);
    return value;
  };
}

// A password: never trimmed. bcrypt only reads the first 72 characters, so we stop there.
function password({ min = 1, message }) {
  return (value) => {
    if (typeof value !== 'string' || value.length < min) throw httpError(400, message);
    if (value.length > 72) throw httpError(400, 'The password must have 72 characters at most.');
    return value;
  };
}

// A list: each element is an object checked with its own rules.
//   list({ day: integer(...), start: time(...) }, { max: 30, message: 'Send the list of hours.' })
function list(rules, { max, message }) {
  return (value) => {
    if (!Array.isArray(value) || value.length > max) throw httpError(400, message);
    return value.map((element) => checkFields(element, rules));
  };
}

// Applies one rule per field. The result only contains the fields that have a rule:
// anything else in the request (role: 'admin'...) is dropped here.
function checkFields(data, rules) {
  const source = data && typeof data === 'object' ? data : {}; // no body at all -> every field is missing
  const clean = {};
  for (const [field, rule] of Object.entries(rules)) {
    const value = rule(source[field]);
    if (value !== undefined) clean[field] = value;
  }
  return clean;
}

module.exports = { text, oneOf, integer, date, time, id, password, list, checkFields };
