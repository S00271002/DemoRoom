import { registrationSchema, loginSchema } from "../models/userModel.js";
import { Router } from "express";
import { UserService } from "../services/userService.js";
import { PasswordService } from "../services/passwordService.js";
import { AuthService } from "../services/auth.js";

const userService = new UserService();
const passwordService = new PasswordService();

const router = Router({ mergeParams: true });
const authService = new AuthService();

declare module "express-session" {
    interface SessionData {
        userId?: string;
    }
}

// base route is "/api/users"

//register route for user registration
router.post("/register", async (req, res) => {
    const result = registrationSchema.shape.body.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: "Invalid registration",
            errors: result.error.issues
        });
    }

    const { username, email, password } = result.data;
    
    const existingUser = await userService.getUserByEmail(email); //checks if the email is already registered
    if (existingUser) {
        return res.status(409).json({
            message: "Email is already registered"
        });
    }

    const user = await userService.createUser(username, email, password);
    res.status(201).json(user);
});

//login route for user authentication
router.post("/login", async (req, res, next) => {
    const result = loginSchema.shape.body.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: "Email and password are required",
            errors: result.error.issues
        });
    }

    const { email, password } = result.data;
    const user = await userService.getUserForLogin(email);
    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    //verifies the provided password against the stored password hash
    const passwordMatches = await passwordService.verifyPassword(user.passwordHash, password);
    if (!passwordMatches) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    req.session.regenerate((error) => { //creates a fresh session Id
        if (error) {
            return next(error);
        }

        const userId = user._id.toString();
        req.session.userId = userId;

        const token = authService.createToken({
            sub: userId,
            email: user.email
        });

        res.status(200).json({
            token,
            user: {
                id: userId,
                username: user.username,
                email: user.email
            }
        });
    });
});

router.get("/me", async (req, res) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "You are not logged in" });
    }

    const user = await userService.getUserById(userId);

    if (!user) {
        return res.status(401).json({ message: "You are not logged in" });
    }

    res.json({
        id: user._id.toString(),
        username: user.username,
        email: user.email
    });
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie("connect.sid");
        res.status(204).end();
    });
});

export default router;
