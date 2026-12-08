
import { Router } from "express";

import { createClient } from "../controllers/clientController.js";

import { validate } from "../middleware/validate.js";
import { clientSchema } from "../validators/clientValidator.js";

const router = Router();

// POST /api/clients
router.post(
  "/",
  validate(clientSchema),
  createClient
);

export default router;
