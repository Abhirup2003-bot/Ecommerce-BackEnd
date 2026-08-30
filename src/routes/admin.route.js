import { Router } from "express";

import {
  deleteUser,
  getAllUser,
  updateUser,
} from "../controllers/auth.controller.js";

import { verifyJWT, checkRole } from "../middleware/verifyJWT.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| User Management
|--------------------------------------------------------------------------
*/

// Get all users
router.get("/get-all-users", verifyJWT, checkRole, getAllUser);

// Delete user
router.post("/delete-user/:id", verifyJWT, checkRole, deleteUser);

// Update user
router.patch("/update-user/:id", verifyJWT, checkRole, updateUser);

export default router;
