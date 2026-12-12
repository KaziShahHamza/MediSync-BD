// server/scripts/seedDemoBloodRequests.js

// Seeds 6 realistic demo blood requests flagged with isDemo: true.
// Idempotent: refreshes existing demo requests so they remain active without duplicating.

import "dotenv/config";

import mongoose from "mongoose";

import BloodRequest from "../models/BloodRequest.js";

// Far-future expiry so MongoDB's TTL index never removes seeded demo requests.
const PERSISTENT_DEMO_EXPIRY = new Date("2099-12-31T23:59:59.000Z");

const DEMO_BLOOD_REQUESTS = [
  {
    bloodGroup: "A+",
    bagsNeeded: 2,
    neededWithinDays: 5,
    compensationOffered: true,
    location: { district: "Dhaka", upazila: "Dhanmondi" },
    hospital: {
      name: "Square Hospital",
      address: "18/F, Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath",
    },
    contactPhone: "01711000101",
    requesterName: "Demo Requester (Amina)",
    notes: "Scheduled surgery support. Demo sample entry.",
    isDemo: true,
  },
  {
    bloodGroup: "O+",
    bagsNeeded: 1,
    neededWithinDays: 3,
    compensationOffered: false,
    location: { district: "Dhaka", upazila: "Shahbagh" },
    hospital: {
      name: "Dhaka Medical College Hospital",
      address: "Secretariat Road, Shahbagh, Dhaka",
    },
    contactPhone: "01812000202",
    requesterName: "Demo Requester (Rafiq)",
    notes: "Ward 204 patient. Demo sample entry.",
    isDemo: true,
  },
  {
    bloodGroup: "B+",
    bagsNeeded: 3,
    neededWithinDays: 7,
    compensationOffered: true,
    location: { district: "Dhaka", upazila: "Uttara" },
    hospital: {
      name: "Evercare Hospital Dhaka",
      address: "Plot 81, Block E, Bashundhara R/A, Dhaka",
    },
    contactPhone: "01913000303",
    requesterName: "Demo Requester (Nusrat)",
    notes: "Thalassemia care. Demo sample entry.",
    isDemo: true,
  },
  {
    bloodGroup: "AB+",
    bagsNeeded: 1,
    neededWithinDays: 4,
    compensationOffered: false,
    location: { district: "Chattogram", upazila: "Panchlaish" },
    hospital: {
      name: "Chattogram Medical College Hospital",
      address: "57 K.B. Fazlul Kader Road, Panchlaish, Chattogram",
    },
    contactPhone: "01614000404",
    requesterName: "Demo Requester (Tanvir)",
    notes: "Post-operative recovery. Demo sample entry.",
    isDemo: true,
  },
  {
    bloodGroup: "O-",
    bagsNeeded: 2,
    neededWithinDays: 2,
    compensationOffered: true,
    location: { district: "Sylhet", upazila: "Sylhet Sadar" },
    hospital: {
      name: "MAG Osmani Medical College Hospital",
      address: "Medical Road, Kajolshah, Sylhet",
    },
    contactPhone: "01715000505",
    requesterName: "Demo Requester (Farhana)",
    notes: "Rare group needed. Demo sample entry.",
    isDemo: true,
  },
  {
    bloodGroup: "A-",
    bagsNeeded: 1,
    neededWithinDays: 6,
    compensationOffered: false,
    location: { district: "Dhaka", upazila: "Mirpur" },
    hospital: {
      name: "National Heart Foundation Hospital",
      address: "Plot 7/2, Section 2, Mirpur, Dhaka",
    },
    contactPhone: "01816000606",
    requesterName: "Demo Requester (Kamrul)",
    notes: "Cardiac procedure support. Demo sample entry.",
    isDemo: true,
  },
];

async function seedDemoBloodRequests() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set in server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  // Remove previous seeded demo requests so re-running stays idempotent.
  await BloodRequest.deleteMany({ isDemo: true });

  const now = new Date();
  const docs = DEMO_BLOOD_REQUESTS.map((item) => ({
    ...item,
    createdAt: now,
    expiresAt: PERSISTENT_DEMO_EXPIRY,
  }));

  await BloodRequest.insertMany(docs);
  console.log(`Seeded ${docs.length} demo blood requests.`);
  await mongoose.disconnect();
}

seedDemoBloodRequests().catch((error) => {
  console.error("Failed to seed demo blood requests:", error);
  process.exit(1);
});
