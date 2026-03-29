/**
 * Central configuration for all environment-resolved values.
 * Import from here instead of inlining process.env.NEXT_PUBLIC_API_URL everywhere.
 */
export const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
