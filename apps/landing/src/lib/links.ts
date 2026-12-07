/** Where the other Alajo sites live. Set per deployment; local defaults match the dev ports. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo-jade.vercel.app" : "http://localhost:3490")).replace(/\/$/, "");
export const DOCS_URL = (process.env.NEXT_PUBLIC_DOCS_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo-docs.vercel.app" : "http://localhost:3492")).replace(/\/$/, "");
