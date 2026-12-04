import { handleCors } from "../_shared/cors.ts";
import { checkRateLimit } from "../_shared/rateLimiter.ts";
import { createUserClient } from "../_shared/supabaseClient.ts";
import { jsonResponse, errorResponse } from "../_shared/response.ts";
import { validateSignupInput } from "./validator.ts";
import { parseJsonBody } from "../_shared/request.ts";

export async function handleSignup(req: Request): Promise<Response> {
    // Handling CORS preflight.
    const corsResponse = handleCors(req);
    if (corsResponse) {
        return corsResponse;
    }

    // Enforcing POST method.
    if (req.method !== "POST") {
        return errorResponse("Method not allowed. Use POST.", 405);
    }

    // Applying rate limiting (max 3 signup attempts per min per IP).
    const rateLimitResponse = checkRateLimit(req, {
        maxRequests: 4,
        windowMs: 60_000,
        prefix: "signup",
    });

    if (rateLimitResponse) {
        return rateLimitResponse;
    }

    try {
        // Parsing incoming JSON body with size guardrail.
        const parsed = await parseJsonBody(req, { maxBytes: 8 * 1024 });
        if (!parsed.ok) {
            return parsed.response
        }
        const rawBody = parsed.data

        // Validating signup fields.
        const validation = validateSignupInput(rawBody);
        if (!validation.valid) {
            return errorResponse("Validation failed.", 400, validation.errors);
        }

        const { fullName, email, password } = validation.data;

        // Creating user in supabase auth.
        const supabase = createUserClient();
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName,
                },
            },
        });

        if (error) {
            console.error("Supabase auth signup error.", {
                message: error.message,
                status: error.status,
                code: error.code,
            });

            const msg = error.message.toLowerCase();

            if (
                error.code === "email_exits" ||
                error.code === "user_already_exists" ||
                msg.includes("already registered") ||
                msg.includes("already exists")
            ) {
                return errorResponse("An account with this email already exists.", 409);
            }

            if (msg.includes("password")) {
                return errorResponse("Password does not meet security requirements.", 400);
            }

            return errorResponse("Unable to complete signup right now. Please try again later.", 400);
        }

        return jsonResponse(
            {
                message: "Signup successful."
            },
            201
        );
    } catch (err) {
        console.error("Signup handler error: ", err);
        return errorResponse("Invalid JSON payload or internal server error.", 500);
    }
}

Deno.serve(handleSignup);