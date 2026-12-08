import { handleCors } from "../_shared/cors.ts";
import { checkRateLimit } from "../_shared/rateLimiter.ts";
import { createUserClient } from "../_shared/supabaseClient.ts";
import { jsonResponse, errorResponse } from "../_shared/response.ts";
import { validateLoginInput } from "./validator.ts";
import { parseJsonBody } from "../_shared/request.ts";
import { RequestTimeoutError, withTimeout } from "../_shared/timeout.ts";

export async function handleLogin(req: Request): Promise<Response> {
    // CORS preflight.
    const corsResponse = handleCors(req);
    if (corsResponse) {
        return corsResponse;
    }

    // Enforcing POST method.
    if (req.method !== "POST") {
        return errorResponse("Method not allowed. Use POST.", 405);
    }

    // Rate limiting login attempts.
    const rateLimitResponse = checkRateLimit(req, {
        maxRequests: 4,
        windowMs: 60_000,
        prefix: "login",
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

        // Validating login fields.
        const validation = validateLoginInput(parsed.data);
        if (!validation.valid) {
            return errorResponse("Validation failed.", 400, validation.errors);
        }

        const { email, password } = validation.data;
        const supabase = createUserClient();

        // Matching the inputted fields with supabase's auth.
        type SignInResult = Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>;
        
        let authResult: SignInResult;
        try {
            authResult = await withTimeout<SignInResult>(
                supabase.auth.signInWithPassword({
                    email,
                    password,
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

        const { data, error } = authResult;
        if (error) {
            console.error("Supabase auth login error." , {
                message: error.message,
                status: error.status,
                code: error.code,
            });

            return errorResponse("Invalid email or password.", 401);
        }

        if (!data.session) {
            console.error("Supabase auth login returned incomplete session.");
            return errorResponse("Unable to complete login. Please try again.", 401)
        }

        if (!data.user) {
            console.error("Supabase auth login returned incomplete user data.");
            return errorResponse("Unable to complete login. Please try again later.")
        }

        return jsonResponse(
            {
                message: "Login successful.",
                session: {
                    access_token: data.session.access_token,
                    refresh_token: data.session.refresh_token,
                    expires_at: data.session.expires_at,
                    expires_in: data.session.expires_in
                },
                user: {
                    id: data.user.id,
                    email: data.user.email,
                },
            },
            200
        );
    } catch (err) {
        console.error("Login handler error: ", err);
        return errorResponse("Internal server error.", 500);
    }
}

Deno.serve(handleLogin);
