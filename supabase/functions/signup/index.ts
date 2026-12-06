import { handleCors } from "../_shared/cors.ts";
import { checkRateLimit } from "../_shared/rateLimiter.ts";
import { createUserClient } from "../_shared/supabaseClient.ts";
import { jsonResponse, errorResponse } from "../_shared/response.ts";
import { validateSignupInput } from "./validator.ts";
import { parseJsonBody } from "../_shared/request.ts";
import { RequestTimeoutError, withTimeout } from "../_shared/timeout.ts";

export async function handleSignup(req: Request): Promise<Response> {
    // CORS preflight.
    const corsResponse = handleCors(req);
    if (corsResponse) {
        return corsResponse;
    }

    // Enforcing POST method.
    if (req.method !== "POST") {
        return errorResponse("Method not allowed. Use POST.", 405);
    }

    // Rate limiting signup attempts.
    const rateLimitResponse = checkRateLimit(req, {
        maxRequests: 4,
        windowMs: 60_000,
        prefix: "signup",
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

        // Validating signup fields.
        const validation = validateSignupInput(parsed.data);
        if (!validation.valid) {
            return errorResponse("Validation failed.", 400, validation.errors);
        }

        const { fullName, email, password } = validation.data;
        const supabase = createUserClient();

        // Creating user in Supabase Auth with timeout protection.
        type signUpResult = Awaited<ReturnType<typeof supabase.auth.signUp>>;

        let authResult: signUpResult;
        try {
            authResult = await withTimeout(
                supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        },
                    },
                }),
                6000
            );
        } catch (err) {
            if (err instanceof RequestTimeoutError) {
                return errorResponse(
                    "The request timed out while processing. Please try again later.",
                    504
                );
            }
            throw err;
        }

        const { error } = authResult;
        if (error) {
            console.error("Supabase auth signup error.", {
                message: error.message,
                status: error.status,
                code: error.code,
            });

            const msg = error.message.toLowerCase();

            if (
                error.code === "email_exists" ||
                error.code === "user_already_exists" ||
                msg.includes("already registered") ||
                msg.includes("already exists")
            ) {
                return errorResponse("An account with this email already exists.", 409);
            }

            if (msg.includes("password")) {
                return errorResponse("Password does not meet security requirements.", 400);
            }

            return errorResponse(
                "Unable to complete signup right now. Please try again later.",
                400
            );
        }

        return jsonResponse(
            {
                message: "Signup successful.",
            },
            201
        );
    } catch (err) {
        console.error("Signup handler error:", err);
        return errorResponse("Internal server error.", 500);
    }
}

Deno.serve(handleSignup);