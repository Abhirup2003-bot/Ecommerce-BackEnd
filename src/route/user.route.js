import { Router } from "express";
import {
  getProfile,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
} from "../controller/auth.controller.js";
import { upload } from "../middleware/multer.middleware.js";
import { verifyJWT } from "../middleware/verifyJWT.js";
import { getAllProducts } from "../controller/product.controller.js";

const router = Router();

router.route("/register-user").post(upload.single("avatar"), registerUser);
router.route("/login-user").post(loginUser);
router.route("/logout-user").post(verifyJWT, logoutUser);
router.route("/profile").get(verifyJWT, getProfile);
router
  .route("/update-profile")
  .patch(verifyJWT, upload.single("avatar"), updateProfile);
router.route("/get-all-products").get(getAllProducts);
export default router;
