

import { Router } from "express";

import { createContact } from "../controllers/contactController.js";

import { validate } from "../middleware/validate.js";
import { contactSchema } from "../validators/contactValidator.js";

const router = Router();

// POST /api/contact
router.post(
  "/",
  validate(contactSchema),
  createContact
);

export default router;
