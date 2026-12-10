import { UserModel } from "../models/userModel.js";
import { PasswordService } from "./passwordService.js";

const passwordService = new PasswordService();

export class UserService {
    //gets a specific user by their email address
    async getUserByEmail(email: string) {
        return await UserModel.findOne({
            email: email.trim().toLowerCase()
        }).exec();
    }

    //includes the password hash for credential verification
    async getUserForLogin(email: string) {
        return await UserModel.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordHash");
    }

    //creates a new user with the given username, email, and password
    async createUser(username: string, email: string, password: string) {
        const passwordHash = await passwordService.hashPassword(password);

        const user = await UserModel.create({
            username: username.trim(),
            email: email.trim().toLowerCase(),
            passwordHash
        });

        return {
            id: user._id.toString(),
            username: user.username,
            email: user.email
        };
    }

    async getUserById(id: string) {
        return await UserModel.findById(id).exec();
    }
}
