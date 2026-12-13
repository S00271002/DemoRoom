import { Router } from "express";
import { AuthController } from "../controllers/auth.js";
import { authenticateJWT } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { loginSchema, registrationSchema } from "../models/userModel.js";

const router = Router();
const authController = new AuthController();

router.post("/register", validate(registrationSchema, "Invalid registration"), authController.register);

router.post("/login", validate(loginSchema, "Email and password are required"), authController.login);

router.get("/me", authenticateJWT, authController.me);

export default router;
