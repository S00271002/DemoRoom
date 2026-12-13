import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { AuthService } from "../src/services/auth.js";

vi.mock("../src/config/env.js", () => ({
    env: { jwtSecret: "demoroom-test-secret-for-signed-tokens", jwtExpiresIn: "15m" }
}));

// Replace database calls so these tests do not change real demos.
const services = vi.hoisted(() => ({
    getAllDemos: vi.fn(),
    getDemoById: vi.fn(),
    createDemo: vi.fn(),
    deleteDemo: vi.fn(),
    removeUpload: vi.fn(),
    createDemoVersion: vi.fn(),
    getVersionById: vi.fn(),
    getBandById: vi.fn()
}));

vi.mock("../src/services/demoService.js", () => ({
    DemoService: class {
        getAllDemos = services.getAllDemos;
        getDemoById = services.getDemoById;
        createDemo = services.createDemo;
        removeUpload = services.removeUpload;
        deleteDemo = services.deleteDemo;
    }
}));

vi.mock("../src/services/demoVersionService.js", () => ({
    DemoVersionService: class {
        createDemoVersion = services.createDemoVersion;
        getVersionById = services.getVersionById;
    }
}));

vi.mock("../src/services/bandService.js", () => ({
    BandService: class {
        findBandById = services.getBandById;
    }
}));

// Upload fixtures go in a temporary folder, away from real recordings.
const originalDirectory = process.cwd();
const testDirectory = mkdtempSync(path.join(tmpdir(), "demoroom-tests-"));
process.chdir(testDirectory);

const demoRoutes = (await import("../src/routes/demoRoutes.js")).default;
const versionRoutes = (await import("../src/routes/versionRoutes.js")).default;

const demoId = "507f1f77bcf86cd799439011";
const bandId = "507f1f77bcf86cd799439012";
const userId = "507f1f77bcf86cd799439013";
const missingId = "507f1f77bcf86cd799439099";

const app = express();
app.use(express.json());

const authService = new AuthService();
const token = authService.createToken({ sub: userId, email: "owner@example.test" });

app.use("/api/demos", demoRoutes);
app.use("/api/demos/:id/versions", versionRoutes);
app.use(errorHandler);

let demo: any;

beforeEach(() => {
    vi.resetAllMocks();

    demo = {
        _id: demoId,
        bandId,
        userId,
        title: "Guitar idea",
        description: "First draft",
        save: vi.fn().mockResolvedValue(undefined),
        set: vi.fn()
    };

    services.getAllDemos.mockResolvedValue([demo]);
    services.getDemoById.mockResolvedValue(demo);
    services.createDemo.mockResolvedValue(demo);
    services.deleteDemo.mockResolvedValue(true);
    services.createDemoVersion.mockResolvedValue({ versionNumber: 1 });
    services.getBandById.mockResolvedValue({ memberIds: [userId] });
});

afterAll(() => {
    process.chdir(originalDirectory);

    // Remove only the temporary directory created by this test file.
    if (
        path.dirname(testDirectory) === path.resolve(tmpdir()) &&
        path.basename(testDirectory).startsWith("demoroom-tests-")
    ) {
        rmSync(testDirectory, { recursive: true });
    }
});

describe("Bearer authentication", () => {
    it("rejects an edit without a token before looking up the demo", async () => {
        await request(app).patch(`/api/demos/${demoId}`)
            .send({ title: "New title" })
            .expect(401);

        expect(services.getDemoById).not.toHaveBeenCalled();
    });

    it("rejects an invalid token", async () => {
        await request(app).patch(`/api/demos/${demoId}`)
            .set("Authorization", "Bearer invalid-token")
            .send({ title: "New title" })
            .expect(401);

        expect(services.getDemoById).not.toHaveBeenCalled();
    });

    it("rejects an edit from a signed-in user who does not own the demo", async () => {
        const otherToken = authService.createToken({
            sub: "507f1f77bcf86cd799439015",
            email: "other@example.test"
        });

        await request(app).patch(`/api/demos/${demoId}`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ title: "New title" })
            .expect(403);

        expect(demo.save).not.toHaveBeenCalled();
    });
});

describe("Demo CRUD", () => {
    it("creates a demo with valid data", async () => {
        const response = await request(app).post("/api/demos").set("Authorization", `Bearer ${token}`)
            .field("title", "Guitar idea")
            .field("description", "First draft")
            .field("bandId", bandId)
            .attach("audio", Buffer.from("ID3 test fixture"), "test.mp3");

        expect(response.status).toBe(201);
        expect(response.body.demo._id).toBe(demoId);
    });

    it("rejects a demo with an empty title", async () => {
        const response = await request(app).post("/api/demos").set("Authorization", `Bearer ${token}`)
            .field("title", "")
            .field("description", "First draft")
            .field("bandId", bandId)
            .attach("audio", Buffer.from("ID3 test fixture"), "test.mp3");

        expect(response.status).toBe(400);
        expect(services.createDemo).not.toHaveBeenCalled();
    });

    it("gets all demos", async () => {
        const response = await request(app).get("/api/demos");

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
    });

    it("gets one demo", async () => {
        const response = await request(app).get(`/api/demos/${demoId}`);

        expect(response.status).toBe(200);
        expect(response.body.title).toBe("Guitar idea");
    });

    it("returns 404 when deleting a missing demo", async () => {
        services.getDemoById.mockResolvedValue(null);

        const response = await request(app).delete(`/api/demos/${missingId}`).set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
    });

    it("updates a demo with PUT", async () => {
        const response = await request(app).put(`/api/demos/${demoId}`).set("Authorization", `Bearer ${token}`)
            .send({ title: "New title", description: "New description" });

        expect(response.status).toBe(200);
        expect(response.body.title).toBe("New title");
        expect(demo.save).toHaveBeenCalledOnce();
    });

    it("returns 404 when updating a missing demo", async () => {
        services.getDemoById.mockResolvedValue(null);
        const response = await request(app).put(`/api/demos/${missingId}`).set("Authorization", `Bearer ${token}`)
            .send({ title: "New title", description: "New description" });

        expect(response.status).toBe(404);
    });

    it("rejects invalid PUT data", async () => {
        const response = await request(app).put(`/api/demos/${demoId}`).set("Authorization", `Bearer ${token}`)
            .send({ title: "", description: "First draft" });

        expect(response.status).toBe(400);
        expect(demo.save).not.toHaveBeenCalled();
    });

    it("deletes a demo", async () => {
        const response = await request(app).delete(`/api/demos/${demoId}`).set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(204);
        expect(services.deleteDemo).toHaveBeenCalledWith(demoId);
    });

    it("returns 404 when deleting a missing demo", async () => {
        services.deleteDemo.mockResolvedValue(false);
        const response = await request(app).delete(`/api/demos/${missingId}`).set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
    });
});

describe("Recording playback", () => {
    const url = `/api/demos/${demoId}/versions/1/audio`;

    it("streams a bundled recording for a legacy Windows upload", async () => {
        mkdirSync("recordings", { recursive: true });
        writeFileSync("recordings/ratchet-crew.mp3", "ID3 fixture");
        services.getVersionById.mockResolvedValue({
            audioPath: "C:\\old\\uploads\\4bb38d80-2612-4b6b-9a78-c245a424c42a.mp3"
        });
        const response = await request(app).get(url).set("Range", "bytes=0-2");
        expect(response.status).toBe(206);
        expect(response.body.toString()).toBe("ID3");
    });

    it("serves a relative upload", async () => {
        writeFileSync("uploads/take.mp3", "ID3 fixture");
        services.getVersionById.mockResolvedValue({ audioPath: "uploads/take.mp3" });
        await request(app).get(url).expect(200);
    });

    it("rejects paths outside the recording folders", async () => {
        writeFileSync("private.mp3", "ID3 fixture");
        services.getVersionById.mockResolvedValue({ audioPath: "uploads/../private.mp3" });
        await request(app).get(url).expect(404);
    });
});

describe("Version upload", () => {
    it("creates a version with an MP3 and change note", async () => {
        const response = await request(app).post(`/api/demos/${demoId}/versions`).set("Authorization", `Bearer ${token}`)
            .field("changeNote", "Added chorus")
            .attach("audio", Buffer.from("ID3 test fixture"), "take.MP3")
            .timeout({ deadline: 2000 });

        expect(response.status).toBe(201);
        expect(response.body.versionNumber).toBe(1);
        expect(services.createDemoVersion).toHaveBeenCalledWith(
            demoId,
            expect.stringMatching(/\.mp3$/),
            "Added chorus"
        );
    });
});
