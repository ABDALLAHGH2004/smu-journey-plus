// middleware/validate.js
// Checks the body of a request BEFORE the controller runs. Used on every POST, PATCH and PUT.
//
//   router.post('/', validate({ title: text({ required: 'Title is required.', max: 80, label: 'Title' }) }), createItem);
//
// After it, req.body is a new object that only contains the fields with a rule, already cleaned.
// A wrong value, or no body at all, stops here with a 400 and a message the user can read.
// The rules are built in utils/fields.js. What depends on the database (is this room free? is this
// my own post?) stays in the controllers.

const { checkFields } = require('../utils/fields');

function validate(rules) {
  return (req, res, next) => {
    req.body = checkFields(req.body, rules); // throws httpError(400): Express sends it to errorHandler
    next();
  };
}

module.exports = validate;
