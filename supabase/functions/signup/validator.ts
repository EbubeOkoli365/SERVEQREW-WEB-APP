import type { signupRequest } from './types.ts';
import { sanitizeName, sanitizeEmail } from '../_shared/sanitizer.ts';

export type ValidationResult<T> = 
| { valid: true; data: T }
| { valid: false; errors: Record<string, string> };

export function validateSignupInput(input: unknown): ValidationResult<signupRequest> {
    if (typeof input !== "object" || input == null || Array.isArray(input)) {
        return {
            valid: false,
            errors: { body: "Request body must be a JSON object."},
        };
    }

    const body = input as Record<string, unknown>;
    const errors: Record<string, string> = {};

    // Validating required fields. 
    // Full name.
    const fullName = sanitizeName(body.fullName);
    if (!fullName) {
        errors.fullName = "Full name is required.";
    } else if (fullName.length < 3 || fullName.length > 30) {
        errors.fullName = "Full name must be between 3 and 30 characters long.";        
    }

    // Email.
    const email = sanitizeEmail(body.email);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
        errors.email = "Email is required.";
    } else if (email.length < 4 || email.length > 70) {
        errors.email = "Email must be between 4 and 70 characters long."
    } else if (!emailRegex.test(email)) {
        errors.email = "Please enter a valid email address."
    }

    // Password.
    const password = typeof body.password === "string" ? body.password : "";
    if (!password) {
        errors.password = "Password is required."
    } else if (password.length < 6 || password.length > 8) {
        errors.password = "Password must be between 6 and 8 characters long.";
    }
    
    // Returning results.
    if (Object.keys(errors).length > 0) {
        return { valid: false, errors };
    }

    // Returning the validated data if all checks pass.
    return {
        valid: true,
        data: {
            fullName,
            email,
            password,    
    }};
}

