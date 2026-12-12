// What the user req body looks like.
export interface forgotPasswordRequest {
    email: string;
}

// What the user object looks like in supabase.
export interface userRecord extends forgotPasswordRequest  {
    id: string;
    created_at: string;
}