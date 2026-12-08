
import mongoose from "mongoose";

import Career from "../models/Career.js";
import Client from "../models/Client.js";
import Contact from "../models/Contact.js";

const recruitmentStatuses = [
  "NEW",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW_SCHEDULED",
  "SELECTED",
  "REJECTED",
];

// --------------------------------------------------
// Dashboard overview
// GET /api/hr/dashboard/overview
// --------------------------------------------------

export async function getOverview(req, res, next) {
  try {
    const [
      totalApplicants,
      verifiedApplicants,
      totalClients,
      totalContacts,
      pendingApplicants,
      applicationsByRole,
      applicationsByStatus,
    ] = await Promise.all([
      Career.countDocuments(),

      Career.countDocuments({
        emailVerified: true,
        phoneVerified: true,
      }),

      Client.countDocuments(),

      Contact.countDocuments(),

      Career.countDocuments({
        status: "pending_verification",
      }),

      Career.aggregate([
        {
          $group: {
            _id: "$position",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]),

      Career.aggregate([
        {
          $group: {
            _id: {
              $ifNull: ["$recruitmentStatus", "NEW"],
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.json({
      success: true,
      data: {
        totalApplicants,
        verifiedApplicants,
        totalClientEnquiries: totalClients + totalContacts,
        totalClientFormSubmissions: totalClients,
        totalContactSubmissions: totalContacts,
        pendingVerification: pendingApplicants,
        applicationsByRole,
        applicationsByStatus,
      },
    });
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// Application count grouped by position
// GET /api/hr/dashboard/by-role
// --------------------------------------------------

export async function getApplicationsByRole(req, res, next) {
  try {
    const result = await Career.aggregate([
      {
        $group: {
          _id: "$position",
          total: { $sum: 1 },
          verified: {
            $sum: {
              $cond: [
                {
                  $and: [
                    "$emailVerified",
                    "$phoneVerified",
                  ],
                },
                1,
                0,
              ],
            },
          },
          pendingVerification: {
            $sum: {
              $cond: [
                {
                  $eq: ["$status", "pending_verification"],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// Applicant listing with filters and pagination
// GET /api/hr/applications
// --------------------------------------------------

export async function getApplications(req, res, next) {
  try {
    const {
      position,
      experience,
      location,
      recruitmentStatus,
      verificationStatus,
      from,
      to,
      search,
      page = "1",
      limit = "20",
    } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const filter = {};

    if (position) filter.position = position;
    if (experience) filter.experience = experience;
    if (location) filter.location = location;

    if (recruitmentStatus) {
      if (!recruitmentStatuses.includes(recruitmentStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid recruitment status.",
        });
      }

      filter.recruitmentStatus = recruitmentStatus;
    }

    if (verificationStatus === "VERIFIED") {
      filter.emailVerified = true;
      filter.phoneVerified = true;
    } else if (verificationStatus === "PENDING") {
      filter.$or = [
        { emailVerified: false },
        { phoneVerified: false },
      ];
    }

    if (from || to) {
      filter.createdAt = {};

      if (from) {
        const start = new Date(from);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        filter.createdAt.$gte = start;
      }

      if (to) {
        const end = new Date(to);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search) {
      const escaped = String(search)
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const searchFilter = {
        $or: [
          { firstName: { $regex: escaped, $options: "i" } },
          { lastName: { $regex: escaped, $options: "i" } },
          { email: { $regex: escaped, $options: "i" } },
        ],
      };

      if (filter.$or) {
        filter.$and = [
          { $or: filter.$or },
          searchFilter,
        ];
        delete filter.$or;
      } else {
        Object.assign(filter, searchFilter);
      }
    }

    const skip = (pageNumber - 1) * pageSize;

    const [applications, total] = await Promise.all([
      Career.find(filter)
        .select("-resume.storageKey")
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),

      Career.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: applications,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// Single applicant details
// GET /api/hr/applications/:id
// --------------------------------------------------

export async function getApplicationById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const application = await Career.findById(req.params.id)
      .select("-resume.storageKey")
      .populate("assignedTo", "name email")
      .populate("hrNotes.addedBy", "name email")
      .lean();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    res.json({
      success: true,
      data: application,
    });
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// Update recruitment status
// PATCH /api/hr/applications/:id/status
// --------------------------------------------------

export async function updateRecruitmentStatus(req, res, next) {
  try {
    const { recruitmentStatus } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    if (!recruitmentStatuses.includes(recruitmentStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruitment status.",
      });
    }

    const application = await Career.findByIdAndUpdate(
      req.params.id,
      { $set: { recruitmentStatus } },
      { new: true, runValidators: true }
    ).select("-resume.storageKey");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    res.json({
      success: true,
      message: "Recruitment status updated.",
      data: application,
    });
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// Add an internal HR note
// POST /api/hr/applications/:id/notes
// --------------------------------------------------

export async function addApplicationNote(req, res, next) {
  try {
    const { note } = req.body;

    if (
      typeof note !== "string" ||
      note.trim().length < 2 ||
      note.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Note must contain 2–2000 characters.",
      });
    }

    const application = await Career.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          hrNotes: {
            note: note.trim(),
            addedBy: req.user.id,
          },
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("hrNotes.addedBy", "name email");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    res.json({
      success: true,
      message: "HR note added.",
      data: application.hrNotes,
    });
  } catch (error) {
    next(error);
  }
}
