// server/services/accountDeletionService.js

// Handles self-service account deletion for authenticated users.
// Verifies confirmation and password (when set), blocks demo accounts, and purges all owned data.

import bcrypt from "bcryptjs";

import User from "../models/User.js";
import { purgeUserAccounts } from "./guestService.js";

// Permanently deletes the authenticated user's account and every user-owned record.
export async function deleteUserAccount({ userId, password, confirmation }) {
  if (confirmation !== "DELETE") {
    return {
      status: 400,
      error: 'Please type "DELETE" to confirm account deletion.',
    };
  }

  const user = await User.findById(userId);
  if (!user) {
    return { status: 404, error: "Account not found." };
  }

  // Prevent deletion of shared read-only demo personas.
  if (user.role === "demo") {
    return {
      status: 403,
      error: "Demo accounts cannot be deleted.",
    };
  }

  // Require current password verification for password-based accounts (not Google-only or guest).
  if (user.role !== "guest" && user.password) {
    if (!password) {
      return {
        status: 400,
        error: "Current password is required to delete your account.",
      };
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return {
        status: 400,
        error: "Current password is incorrect.",
      };
    }
  }

  await purgeUserAccounts([user._id]);

  return {
    message: "Your account and all associated health data have been permanently deleted.",
  };
}
