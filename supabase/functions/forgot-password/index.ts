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

        const redirectTo =
        Deno.env.get("PASSWORD_RESET_REDIRECT_URL") ??
        "http://localhost:3000/reset-password";

        type ResetPasswordResult = Awaited<
        ReturnType<typeof supabase.auth.ResetPasswordResultForEmail>
        >;

        let resetResult: ResetPasswordResult;
        try {
            resetResult = await withTimeout(
                supabase.auth.ResetPasswordResultForEmail(email, { redirectTo }),
                8000
            );
        } catch (err) {
            if (err instanceof RequestTimeoutError) {
                console.error("Supabase resetPasswordForEmail timed out: ", err);
                return errorResponse(
                    "Password reset service timed out. Please try again.",
                    504
                );
            }
            throw err;
        }

        const { error } = resetResult;
        if (error) {
            console.error("Supabase auth resetPasswordForEmail error: ", {
                message: error.message,
                status: error.status,
                code: error.code
            });

            // Handling supabase's built in email rate limit.
            if (error.status === 429 || error.code === "over_email_send_rate_limit") {
                return errorResponse(
                    "Too many password reset requests. Please wait a moment before trying again.",
                    429
                );
            }

            return errorResponse(
                "Unable to process password reset request. Please try again later.",
                500
            );
        }

        return jsonResponse(
            {
                message: "If an account with that email exists, a password reset link has been sent."
            },
            200
        );
    } catch (err) {
        console.error("Forgot password handler error: ", err);
        return errorResponse("Internal server error: ", 500);
    }
}

Deno.serve(handleForgotPassword);