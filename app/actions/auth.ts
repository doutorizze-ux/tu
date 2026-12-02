"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, getHomeRouteForUser, verifyPassword } from "../lib/auth";
import { prisma } from "../lib/prisma";

export async function loginUser(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    redirect("/entrar?erro=campos");
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { roles: true },
  });

  if (!user || !user.isActive || !verifyPassword(password, user.password)) {
    redirect("/entrar?erro=credenciais");
  }

  await createSession(user.id);
  redirect(getHomeRouteForUser(user));
}

export async function logoutUser() {
  await destroySession();
  redirect("/entrar");
}
