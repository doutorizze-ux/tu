"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  hashPassword,
  isLabelStaff,
  requireUser,
  verifyPassword,
} from "../lib/auth";
import { prisma } from "../lib/prisma";

export async function updateOwnProfile(formData: FormData) {
  const user = await requireUser();
  const basePath = isLabelStaff(user) ? "/gravadora/perfil" : "/portal/perfil";

  const name = String(formData.get("name") || "").trim();
  const fullName = String(formData.get("fullName") || "").trim() || null;
  const cpf = String(formData.get("cpf") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const city = String(formData.get("city") || "").trim() || null;
  const state = String(formData.get("state") || "").trim().toUpperCase() || null;
  const pixType = String(formData.get("pixType") || "").trim() || null;
  const pixKey = String(formData.get("pixKey") || "").trim() || null;
  const bankInfo = String(formData.get("bankInfo") || "").trim() || null;
  const bio = String(formData.get("bio") || "").trim() || null;

  if (!name) {
    redirect(`${basePath}?erro=nome`);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name },
  });

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {
      displayName: name,
      fullName,
      cpf,
      phone,
      city,
      state,
      pixType,
      pixKey,
      bankInfo,
      bio,
    },
    create: {
      userId: user.id,
      displayName: name,
      fullName,
      cpf,
      phone,
      city,
      state,
      pixType,
      pixKey,
      bankInfo,
      bio,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "UPDATE_OWN_PROFILE",
      entity: "User",
      entityId: user.id,
      metadata: { updatedPix: Boolean(pixKey) },
    },
  });

  revalidatePath(basePath);
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/repasses");
  redirect(`${basePath}?sucesso=perfil`);
}

export async function changeOwnPassword(formData: FormData) {
  const user = await requireUser();
  const basePath = isLabelStaff(user) ? "/gravadora/perfil" : "/portal/perfil";

  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!currentPassword || newPassword.length < 6) {
    redirect(`${basePath}?erro=senha_curta`);
  }

  if (newPassword !== confirmPassword) {
    redirect(`${basePath}?erro=senha_diferente`);
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || !verifyPassword(currentPassword, dbUser.password)) {
    redirect(`${basePath}?erro=senha_atual`);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashPassword(newPassword) },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "CHANGE_OWN_PASSWORD",
      entity: "User",
      entityId: user.id,
    },
  });

  redirect(`${basePath}?sucesso=senha`);
}
