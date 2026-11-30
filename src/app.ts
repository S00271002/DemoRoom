import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./config/openapi.js";
import express from "express";
import demoRoutes from "./routes/demoRoutes.js";
import versionRoutes from "./routes/versionRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import "dotenv/config";
import { errorHandler } from "./middleware/errorHandler.js";
import bandRoutes from "./routes/bandRoutes.js";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";

const app = express();
app.use(express.json());

app.use(cors({
    origin: "http://localhost:4200",
    credentials: true
}));

const secret = process.env.SESSION_SECRET;
const mongoUrl = process.env.MONGODB_URI;

if (!secret || !mongoUrl) {
    throw new Error("SESSION_SECRET and MONGODB_URI must be set");
}

app.use(session({
    secret,
    store: MongoStore.create({ mongoUrl }),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    }
}));

app.get("/", (req, res) => {
    res.send("DemoRoom server is running");
});

app.use("/api/demos", demoRoutes);
app.use("/api/demos/:id/versions", versionRoutes);
app.use("/api/demos/:id/versions/:versionId/comments", commentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bands", bandRoutes);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.get("/openapi.json", (_req, res) => {
    res.json(openApiDocument);
});

app.use(errorHandler);

export default app;
