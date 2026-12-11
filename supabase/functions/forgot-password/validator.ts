import type { forgotPasswordRequest } from "./types.ts";
import { sanitizeEmail } from "../_shared/sanitizer.ts";

export type ValidationResult<T> = 
| { valid: true; data: T }
| { valid: false; errors: Record<string, string> };

