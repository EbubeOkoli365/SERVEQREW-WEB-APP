import { handleCors } from "../_shared/cors.ts";
import { checkRateLimit } from "../_shared/rateLimiter.ts";
import { createUserClient } from "../_shared/supabaseClient.ts";
import { jsonResponse, errorResponse } from "../_shared/response.ts";
import { validateForgotPasswordInput } from "./validator.ts";
import { parseJsonBody } from "../_shared/request.ts";
import { RequestTimeoutError, withTimeout } from "../_shared/timeout.ts";

export async function handleForgotPassword(req: Request): Promise<Response> {
    // CORS preflight.
    const corsResponse = handleCors(req);
    if (corsResponse) {
        return corsResponse;
    }

    // Enforcing POST method.
    if (req.method !== "POST") {
        return errorResponse("Method not allowed. Use POST.", 405);
    }

    // Rate limiting attempts.
    const rateLimitResponse = checkRateLimit(req, {
        maxRequests: 4,
        windowMs: 60_000,
        prefix: "forgot-password",
    });
    if (rateLimitResponse) {
        return rateLimitResponse;
    }

    try {
        // Parsing JSON body with size guardrail.
        const parsed = await parseJsonBody(req, { maxBytes: 8 * 1024 });
        if (!parsed.ok) {
            return parsed.response;
        }

        // Validating forgot-password email field.
        const validation = validateForgotPasswordInput(parsed.data);
        if (!validation.valid) {
            return errorResponse("Validation failed.", 400, validation.errors);
        }

        const { email } = validation.data
        const supabase = createUserClient();

        


    }









}