"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireLabelStaff } from "../lib/auth";
import { prisma } from "../lib/prisma";

export async function createRosterMember(formData: FormData) {
  const staff = await requireLabelStaff();

  const name = String(formData.get("name") || "").trim();
  const fullName = String(formData.get("fullName") || "").trim() || name;
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "").trim();
  const role = String(formData.get("role") || "ARTIST").trim().toUpperCase();
  const cpf = String(formData.get("cpf") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const city = String(formData.get("city") || "").trim() || null;
  const state = String(formData.get("state") || "").trim().toUpperCase() || null;
  const pixType = String(formData.get("pixType") || "").trim() || null;
  const pixKey = String(formData.get("pixKey") || "").trim() || null;
  const contractNotes = String(formData.get("contractNotes") || "").trim() || null;

  const allowedRoles = ["ARTIST", "COMPOSER", "OPERATOR", "ADMIN"];
  if (!name || !email || password.length < 6 || !allowedRoles.includes(role)) {
    redirect("/gravadora/elenco?erro=campos");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect("/gravadora/elenco?erro=email");
  }

  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashPassword(password),
      roles: { create: [{ role }] },
      profile: {
        create: {
          displayName: name,
          fullName,
          cpf,
          phone,
          city,
          state,
          pixType,
          pixKey,
          contractNotes,
        },
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "CREATE_ROSTER_MEMBER",
      entity: "User",
      entityId: created.id,
      metadata: { role, email },
    },
  });

  revalidatePath("/gravadora/elenco");
  redirect("/gravadora/elenco?sucesso=criado");
}

export async function updateRosterPix(formData: FormData) {
  const staff = await requireLabelStaff();

  const userId = String(formData.get("userId") || "").trim();
  const pixType = String(formData.get("pixType") || "").trim() || null;
  const pixKey = String(formData.get("pixKey") || "").trim() || null;
  const contractNotes = String(formData.get("contractNotes") || "").trim() || null;
  const newPassword = String(formData.get("newPassword") || "").trim();

  if (!userId) {
    redirect("/gravadora/elenco?erro=campos");
  }

  await prisma.profile.upsert({
    where: { userId },
    update: { pixType, pixKey, contractNotes },
    create: {
      userId,
      displayName: "Titular",
      pixType,
      pixKey,
      contractNotes,
    },
  });

  if (newPassword.length >= 6) {
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashPassword(newPassword) },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_ROSTER_MEMBER",
      entity: "User",
      entityId: userId,
      metadata: { updatedPassword: newPassword.length >= 6 },
    },
  });

  revalidatePath("/gravadora/elenco");
  redirect("/gravadora/elenco?sucesso=atualizado");
}
