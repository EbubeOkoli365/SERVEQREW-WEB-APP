import { errorResponse } from "./response.ts";

export interface parseJsonOptions {
    maxBytes?: number;
}

export type jsonParseResult = 
| { ok: true; data: unknown }
| { ok: false; response: Response };

const DEFAULT_MAX_BYTES = 16 * 1024; // 16kb.

// Reading and parsing a JSON request body while enforcing a strict byte-size limit.
export async function parseJsonBody(req: Request, options: parseJsonOptions = {} ): Promise<jsonParseResult> {
    const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;

    // Fast pre-check when Content-Length is present and already over limit.
    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader) {
        const declaredLength = Number(contentLengthHeader);
        if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
            return {
                ok: false,
                response: errorResponse(
                    `Request body exceeds maximum allowed size of ${maxBytes} bytes.`,
                    413
                ),
            };
        }
    }

    let rawText: string;
    try {
        rawText = await req.text();
    } catch {
        return {
            ok: false,
            response: errorResponse("Unable to read request body.", 400),
        };
    }

    // Enforcing exact byte length on the actual payload.
    const byteLength = new TextEncoder().encode(rawText).byteLength;
    if (byteLength > maxBytes) {
        return {
            ok: false,
            response: errorResponse(
                `Request body exceeds maximum allowed size of ${maxBytes} bytes.`,
                413
            ),
        };
    }
    
    if (rawText.trim().length === 0) {
        return {
            ok: false,
            response: errorResponse("Request body cannot be empty.", 400),
        };
    }

    try {
        const parsed: unknown = JSON.parse(rawText);
        return { ok: true, data: parsed };
    } catch {
        return {
            ok: false,
            response: errorResponse("Invalid JSON payload.", 400),
        };
    }
}