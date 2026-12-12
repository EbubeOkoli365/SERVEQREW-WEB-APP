import type { forgotPasswordRequest } from "./types.ts";
import { sanitizeEmail } from "../_shared/sanitizer.ts";

export type ValidationResult<T> = 
| { valid: true; data: T }
| { valid: false; errors: Record<string, string> };

export function validateForgotPasswordInput(input: unknown): ValidationResult<forgotPasswordRequest> {
    if (typeof input !== "object" || input == null || Array.isArray(input)) {
        return {
            valid: false,
            errors: { body: "Request body must be a JSON object."},
        };
    }

    const body = input as Record<string, unknown>;
    const errors: Record<string, string> = {};

    // Validating email.
    const email = sanitizeEmail(body.email);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
        errors.email = "Email is required.";
    } else if (email.length < 4 || email.length > 70) {
        errors.email = "Email must be between 4 and 70 characters long."
    } else if (!emailRegex.test(email)) {
        errors.email = "Please enter a valid email address."
    }

    // Returning results.
    if (Object.keys(errors).length > 0) {
        return { valid: false, errors };
    }

    // Returning the validated data if all checks pass.
    return {
        valid: true,
        data: {
            email
        },
    };
}