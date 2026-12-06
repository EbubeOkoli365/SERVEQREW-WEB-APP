import type { loginRequest } from "./types.ts";
import { sanitizeName, sanitizeEmail } from "../_shared/sanitizer.ts";

export type ValidationResult<T> =
| { valid: true; data: T }
| { valid: false, errors: Record<string, string> };

export function validateLoginInput(input: unknown): ValidationResult<loginRequest> {
    if (typeof input !== "object" || input == null || Array.isArray(input)) {
        return {
            valid: false,
            errors: { body: "Request body must be a JSON object."},
        };
    }

    const body = input as Record<string, unknown>;
    










}