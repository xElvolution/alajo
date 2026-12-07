import { redirect } from "next/navigation";

/** The app lives under /app. The marketing site is its own deployment (apps/landing). */
export default function Root() {
  redirect("/app");
}
