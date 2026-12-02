import { redirect } from "next/navigation";
import { getCurrentUser, getHomeRouteForUser } from "./lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(getHomeRouteForUser(user));
  }
  redirect("/entrar");
}
