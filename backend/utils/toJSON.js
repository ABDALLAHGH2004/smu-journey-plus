// utils/toJSON.js
// Shared "toJSON" option for every model: decides what res.json() sends to the browser.
//   _id (ObjectId) -> id (text), because the front end uses item.id
//   __v (Mongoose's internal version number) is removed
// Usage in a schema:  new mongoose.Schema({ ... }, { timestamps: true, toJSON })

const toJSON = {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
};

module.exports = toJSON;
