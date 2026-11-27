// config/db.js
// Connects Mongoose to MongoDB. Called once by server.js (and by seed/seed.js).
// The address comes from backend/.env (MONGO_URI), never from the code.

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;

  // Stop early with a clear message if .env is missing.
  if (!uri) {
    console.error('❌ MONGO_URI is missing. Copy backend/.env.example to backend/.env');
    process.exit(1);
  }

  try {
    // mongoose.connect() returns a promise: we wait until MongoDB answers.
    const connection = await mongoose.connect(uri);
    console.log(`✅ MongoDB connected: ${connection.connection.host} / ${connection.connection.name}`);
  } catch (error) {
    // Most common cause: the MongoDB server is not started.
    console.error('❌ MongoDB connection failed:', error.message);
    console.error('   Is MongoDB running?  brew services start mongodb-community');
    process.exit(1); // without a database the API is useless, so we stop
  }
}

module.exports = connectDB;
