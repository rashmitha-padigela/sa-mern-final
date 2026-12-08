

import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

import {
  getEnquiries,
} from "../controllers/enquiryController.js";

const router = Router();

// Require a valid login.
router.use(authenticate);

// Only HR can access client enquiries.
router.use(authorizeRole("HR"));

router.get("/", getEnquiries);

export default router;
