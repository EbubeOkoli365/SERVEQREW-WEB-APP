// Removing ASCII control characters and trims leading/trailing whitespaces.
export function sanitizeString(value: unknown): string {
    if (typeof value !== "string") {
        return "";
    }

    // Stripping non-printable ASCII control characters and trim ends.
    return value.replace(/[\x00-\x1F\x7F]/g, "").trim();
}

// Trimming ends, removing control chars and collapses multiple spaces into one.
export function sanitizeName(value: unknown): string {
    return sanitizeString(value).replace(/\s+/g, " ");
}

// Normalizing email addresses: trimming whitespaces, stripping control chars and converting to lowercase.
export function sanitizeEmail(value: unknown): string {
    return sanitizeString(value).toLowerCase();
}


