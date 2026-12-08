
import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { downloadResume } from "../controllers/resumeController.js";

import {
  getOverview,
  getApplicationsByRole,
  getApplications,
  getApplicationById,
  updateRecruitmentStatus,
  addApplicationNote,
} from "../controllers/hrController.js";

const router = Router();

// Every route in this file requires authentication.
router.use(authenticate);

// Both Admin and HR can access recruitment data.
router.use(authorizeRole("ADMIN", "HR"));

router.get("/dashboard/overview", getOverview);

router.get("/dashboard/by-role", getApplicationsByRole);

router.get("/applications", getApplications);

router.get("/applications/:id", getApplicationById);



router.get(
  "/applications/:id/resume",
  downloadResume
);

router.patch(
  "/applications/:id/status",
  updateRecruitmentStatus
);

router.post(
  "/applications/:id/notes",
  addApplicationNote
);

export default router;
