import type { ZodIssue } from "zod";

export class ValidationError extends Error {
    constructor(message: string, readonly issues: ZodIssue[]) {
        super(message);
    }
}

export class NotFoundError extends Error {}

export class UnauthorizedError extends Error {}

export class ConflictError extends Error {}
