

import bcrypt from "bcryptjs";
import User from "../models/User.js";

// ADMIN: Create a new HR account
export async function createHRUser(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const hrUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "HR",
      isActive: true,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "HR account created successfully.",
      user: {
        id: hrUser._id,
        name: hrUser.name,
        email: hrUser.email,
        role: hrUser.role,
        isActive: hrUser.isActive,
        createdAt: hrUser.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    next(error);
  }
}

// ADMIN: Get all HR accounts
export async function getUsers(req, res, next) {
  try {
    const users = await User.find({ role: "HR" })
      .select("name email role isActive lastLogin createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
}

// ADMIN: Activate or deactivate an HR account
export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, role: "HR" },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true,
      }
    ).select("name email role isActive lastLogin createdAt");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "HR account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `HR account ${isActive ? "activated" : "deactivated"} successfully.`,
      user,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    next(error);
  }
}

