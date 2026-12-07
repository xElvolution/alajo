/** The documentation site is its own deployment (apps/docs). */
export const DOCS_URL = (process.env.NEXT_PUBLIC_DOCS_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo-docs.vercel.app" : "http://localhost:3492")).replace(/\/$/, "");
