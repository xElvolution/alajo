/** Where the other Alajo sites live. Set per deployment; local defaults match the dev ports. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://app.alajo.xyz" : "http://localhost:3490")).replace(/\/$/, "");
export const DOCS_URL = (process.env.NEXT_PUBLIC_DOCS_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://docs.alajo.xyz" : "http://localhost:3492")).replace(/\/$/, "");
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo.xyz" : "http://localhost:3491")).replace(/\/$/, "");
