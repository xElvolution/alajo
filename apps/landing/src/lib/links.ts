/** Where the other Alajo sites live. Set per deployment; local defaults match the dev ports. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3490").replace(/\/$/, "");
export const DOCS_URL = (process.env.NEXT_PUBLIC_DOCS_URL || "http://localhost:3492").replace(/\/$/, "");
