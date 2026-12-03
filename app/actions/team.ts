"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireLabelAdmin } from "../lib/auth";
import { STAFF_PERMISSIONS } from "../lib/permissions";
import { prisma } from "../lib/prisma";

const VALID_PERMS = new Set<string>(STAFF_PERMISSIONS.map((p) => p.code));

function extractPermissions(formData: FormData): string[] {
  return formData
    .getAll("permissions")
    .map(String)
    .filter((code) => VALID_PERMS.has(code));
}

export async function createStaffAccount(formData: FormData) {
  const admin = await requireLabelAdmin();

  const name = String(formData.get("name") || "").trim();
  const jobTitle = String(formData.get("jobTitle") || "").trim() || "Funcionário Tunix";
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "").trim();
  const accessLevel = String(formData.get("accessLevel") || "OPERATOR").trim().toUpperCase();
  const permissions = extractPermissions(formData);

  if (!name || !email || password.length < 6) {
    redirect("/gravadora/equipe?erro=campos");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect("/gravadora/equipe?erro=email");
  }

  const role = accessLevel === "ADMIN" ? "ADMIN" : "OPERATOR";

  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashPassword(password),
      permissions: role === "ADMIN" ? null : JSON.stringify(permissions),
      roles: { create: [{ role }] },
      profile: {
        create: {
          displayName: name,
          fullName: jobTitle,
        },
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "CREATE_STAFF_ACCOUNT",
      entity: "User",
      entityId: created.id,
      metadata: { role, email, permissions },
    },
  });

  revalidatePath("/gravadora/equipe");
  redirect("/gravadora/equipe?sucesso=criado");
}

export async function updateStaffPermissions(formData: FormData) {
  const admin = await requireLabelAdmin();

  const userId = String(formData.get("userId") || "").trim();
  const accessLevel = String(formData.get("accessLevel") || "OPERATOR").trim().toUpperCase();
  const isActive = formData.get("isActive") === "on";
  const newPassword = String(formData.get("newPassword") || "").trim();
  const permissions = extractPermissions(formData);

  if (!userId) {
    redirect("/gravadora/equipe?erro=campos");
  }

  // Impede que o próprio Admin Master se bloqueie ou perca acesso ADMIN por acidente
  const isSelf = userId === admin.id;
  const role = isSelf ? "ADMIN" : accessLevel === "ADMIN" ? "ADMIN" : "OPERATOR";
  const finalActive = isSelf ? true : isActive;

  await prisma.user.update({
    where: { id: userId },
    data: {
      isActive: finalActive,
      permissions: role === "ADMIN" ? null : JSON.stringify(permissions),
      ...(newPassword.length >= 6 ? { password: hashPassword(newPassword) } : {}),
    },
  });

  await prisma.userRole.deleteMany({ where: { userId } });
  await prisma.userRole.create({ data: { userId, role } });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "UPDATE_STAFF_PERMISSIONS",
      entity: "User",
      entityId: userId,
      metadata: { role, isActive: finalActive, permissions, resetPassword: newPassword.length >= 6 },
    },
  });

  revalidatePath("/gravadora/equipe");
  redirect("/gravadora/equipe?sucesso=atualizado");
}

export async function deleteUserAccount(formData: FormData) {
  const admin = await requireLabelAdmin();

  const userId = String(formData.get("userId") || "").trim();
  const returnTo = String(formData.get("returnTo") || "/gravadora/equipe").trim();
  const safeReturn =
    returnTo === "/gravadora/elenco" ? "/gravadora/elenco" : "/gravadora/equipe";

  if (!userId || userId === admin.id) {
    redirect(`${safeReturn}?erro=nao_permitido`);
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!target) {
    redirect(safeReturn);
  }

  await prisma.$transaction(async (tx) => {
    // Preserva todos os lançamentos do catálogo transferindo ownerId para o Admin Master
    await tx.release.updateMany({
      where: { ownerId: userId },
      data: { ownerId: admin.id },
    });

    await tx.user.delete({ where: { id: userId } });

    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "DELETE_USER_ACCOUNT",
        entity: "User",
        entityId: target.id,
        metadata: { deletedName: target.name, deletedEmail: target.email },
      },
    });
  });

  revalidatePath("/gravadora/equipe");
  revalidatePath("/gravadora/elenco");
  revalidatePath("/gravadora");
  redirect(`${safeReturn}?sucesso=excluido`);
}
