import { Router } from "express";

import {
  getProfile,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
} from "../controllers/auth.controller.js";

import { upload } from "../middleware/multer.middleware.js";
import { verifyJWT } from "../middleware/verifyJWT.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

// Register
router.post("/register-user", upload.single("avatar"), registerUser);

// Login
router.post("/login-user", loginUser);

// Logout
router.post("/logout-user", verifyJWT, logoutUser);

/*
|--------------------------------------------------------------------------
| Profile
|--------------------------------------------------------------------------
*/

// Get profile
router.get("/profile", verifyJWT, getProfile);

// Update profile
router.patch(
  "/update-profile",
  verifyJWT,
  upload.single("avatar"),
  updateProfile,
);

export default router;
