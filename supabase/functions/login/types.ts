// What the user req body looks like (same as my validtaor.ts file).
export interface loginRequest {
    email: string;
    password: string;
}

// What the user object looks like after I create it in supabase.
export interface userRecord extends loginRequest {
    id: string;
    created_at: string;
}