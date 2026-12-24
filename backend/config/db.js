const mongoose = require('mongoose');

/**
 * Cached MongoDB connection helper safe for Vercel serverless cold starts.
 * Reuses the connection across invocations via global._mongooseConn.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    return null;
  }

  if (global._mongooseConn && mongoose.connection.readyState === 1) {
    return global._mongooseConn;
  }

  if (!global._mongoosePromise) {
    global._mongoosePromise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 5,
      })
      .then((conn) => {
        global._mongooseConn = conn;
        return conn;
      })
      .catch((err) => {
        global._mongoosePromise = null;
        throw err;
      });
  }

  global._mongooseConn = await global._mongoosePromise;
  return global._mongooseConn;
}

module.exports = connectDB;
