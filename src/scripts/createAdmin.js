
import "dotenv/config";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";

import User from "../models/User.js";
import connectDB from "../config/db.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function createAdmin() {
  try {
    await connectDB();

    const name = await rl.question("Admin name: ");
    const email = (await rl.question("Admin email: "))
      .trim()
      .toLowerCase();

    const password = await rl.question("Admin password (min 12 chars): ");

    if (password.length < 12 || password.length > 128) {
      throw new Error("Password must contain 12–128 characters.");
    }

    const existingAdmin = await User.findOne({
      role: "ADMIN",
    });

    if (existingAdmin) {
      throw new Error(
        "An Admin account already exists. Use the existing Admin account."
      );
    }

    const existingEmail = await User.findOne({ email });

    if (existingEmail) {
      throw new Error("This email is already registered.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    });

    console.log("Initial Admin account created successfully.");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createAdmin();
