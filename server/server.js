// server/server.js

// Bootstraps the MediSync HTTP server after establishing MongoDB connectivity.
// Starts the scheduled guest cleanup cron job once the database is ready.

import "dotenv/config";

import mongoose from "mongoose";

import app from "./app.js";
import { startGuestCleanupCron } from "./services/guestService.js";

// Establish the MongoDB connection.
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
    startGuestCleanupCron();
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
}

// Start HTTP server after database initialization.
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
