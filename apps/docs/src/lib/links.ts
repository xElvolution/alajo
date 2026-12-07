export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo-jade.vercel.app" : "http://localhost:3490")).replace(/\/$/, "");
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "https://alajo-landing.vercel.app" : "http://localhost:3491")).replace(/\/$/, "");
