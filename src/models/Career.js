import mongoose from "mongoose";

const careerSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      index: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },

    position: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    experience: {
      type: String,
      default: "",
      trim: true,
    },

    location: {
      type: String,
      default: "",
      trim: true,
    },

    coverLetter: {
      type: String,
      default: "",
      trim: true,
      maxlength: 5000,
    },

    resume: {
      originalName: {
        type: String,
        required: true,
      },

      storageKey: {
        type: String,
        required: true,
      },
      mimeType: {
        type: String,
        required: true,
        enum: ["application/pdf"],
      },
      size: {
        type: Number,
        required: true,
        max: 5 * 1024 * 1024,
      },
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    phoneVerified: {
      type: Boolean,
      default: false,
    },

    phoneVerifiedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["pending_verification", "verified", "reviewed", "shortlisted", "rejected", "hired"],
      default: "pending_verification",
      index: true,
    },

    // Separate recruitment workflow from verification status.
    recruitmentStatus: {
      type: String,
      enum: [
        "NEW",
        "UNDER_REVIEW",
        "SHORTLISTED",
        "INTERVIEW_SCHEDULED",
        "SELECTED",
        "REJECTED",
      ],
      default: "NEW",
      index: true,
    },

    // Internal HR notes.
    hrNotes: [
      {
        note: {
          type: String,
          required: true,
          maxlength: 2000,
        },
        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

  },
  { timestamps: true },
);

careerSchema.index({ position: 1, createdAt: -1 });
careerSchema.index({ experience: 1 });
careerSchema.index({ recruitmentStatus: 1, createdAt: -1 });

export default mongoose.model("Career", careerSchema);
