import { Router } from "express";
import { getAllUser } from "../controller/auth.controller.js";
import { verifyJWT, checkRole } from "../middleware/verifyJWT.js";

const router = Router();

router.route("/get-all-users").get(verifyJWT, checkRole, getAllUser);

export default router;
