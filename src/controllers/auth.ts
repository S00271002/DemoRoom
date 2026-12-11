import type { Request, Response } from "express";
import type { z } from "zod";
import type { loginSchema, registrationSchema } from "../models/userModel.js";
import { AuthService } from "../services/auth.js";

type LoginBody = z.infer<typeof loginSchema>["body"];
type RegistrationBody = z.infer<typeof registrationSchema>["body"];

const authService = new AuthService();

export class AuthController {
    register = async (req: Request<{}, unknown, RegistrationBody>, res: Response): Promise<void> => {
        const { username, email, password } = req.body;
        const user = await authService.register(username, email, password);
        res.status(201).json(user);
    };

    login = async (req: Request<{}, unknown, LoginBody>, res: Response): Promise<void> => {
        const { email, password } = req.body;
        const login = await authService.login(email, password);
        res.status(200).json(login);
    };

    me = async (req: Request, res: Response): Promise<void> => {
        const user = await authService.getCurrentUser(req.user!.sub);
        res.json(user);
    };
}
