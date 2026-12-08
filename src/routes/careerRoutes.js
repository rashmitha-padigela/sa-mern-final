
import { Router } from "express";

import { createCareer } from "../controllers/careerController.js";

import  uploadResume from "../middleware/uploadResume.js";
import { validateResume } from "../middleware/validateResume.js";
import { validate } from "../middleware/validate.js";

import { careerSchema } from "../validators/careerValidator.js";

const router = Router();

// POST /api/careers
router.post(
  "/",
  uploadResume.single("resume"),
  validateResume,
  validate(careerSchema),
  createCareer
);

export default router;
