
import { Router } from "express";

import {
  createHRUser,
  getUsers,
  updateUserStatus,
} from "../controllers/adminController.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = Router();

router.use(authenticate);
router.use(authorizeRole("ADMIN"));

router.post("/users", createHRUser);
router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);

export default router;
