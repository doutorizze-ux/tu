"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireLabelStaff } from "../lib/auth";
import { decryptSecret, encryptSecret } from "../lib/crypto-secrets";
import { prisma } from "../lib/prisma";
import {
  createTooLostAuthorizeUrl,
  getTooLostProfile,
  isTooLostOAuthConfigured,
  TOOLOST_API_BASE_URL,
} from "../lib/toolost";

export async function saveLabelSettings(formData: FormData) {
  const staff = await requireLabelStaff();

  const labelName = String(formData.get("labelName") || "").trim() || "Tunix Records";
  const legalName = String(formData.get("legalName") || "").trim() || labelName;
  const cnpj = String(formData.get("cnpj") || "").trim() || null;
  const defaultPLine = String(formData.get("defaultPLine") || "").trim() || `2026 ${labelName}`;
  const defaultCLine = String(formData.get("defaultCLine") || "").trim() || `2026 ${labelName}`;
  const defaultTerritories = String(formData.get("defaultTerritories") || "WORLDWIDE").trim();
  const defaultLanguage = String(formData.get("defaultLanguage") || "pt-BR").trim();
  const autoAssignIsrc = formData.get("autoAssignIsrc") === "on";
  const autoAssignUpc = formData.get("autoAssignUpc") === "on";
  const contactEmail = String(formData.get("contactEmail") || "").trim() || null;
  const contactPhone = String(formData.get("contactPhone") || "").trim() || null;

  await prisma.labelSettings.upsert({
    where: { id: "default" },
    update: {
      labelName,
      legalName,
      cnpj,
      defaultPLine,
      defaultCLine,
      defaultTerritories,
      defaultLanguage,
      autoAssignIsrc,
      autoAssignUpc,
      contactEmail,
      contactPhone,
    },
    create: {
      id: "default",
      labelName,
      legalName,
      cnpj,
      defaultPLine,
      defaultCLine,
      defaultTerritories,
      defaultLanguage,
      autoAssignIsrc,
      autoAssignUpc,
      contactEmail,
      contactPhone,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_LABEL_SETTINGS",
      entity: "LabelSettings",
      entityId: "default",
      metadata: { labelName, cnpj },
    },
  });

  revalidatePath("/gravadora/configuracoes");
  revalidatePath("/gravadora/lancamentos/novo");
  redirect("/gravadora/configuracoes?sucesso=config");
}

export async function startTooLostConnect() {
  const staff = await requireLabelStaff();

  if (!isTooLostOAuthConfigured()) {
    redirect("/gravadora/configuracoes?erro=toolost_env");
  }

  const state = randomBytes(24).toString("hex");
  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "TOOLOST_OAUTH_STARTED",
      entity: "DistributionIntegration",
      entityId: state,
      metadata: { startedAt: new Date().toISOString() },
    },
  });

  const url = createTooLostAuthorizeUrl(state);
  redirect(url);
}

import { refreshStoredAccessToken } from "../lib/distribution-provider";

export async function testTooLostConnection() {
  await requireLabelStaff();

  const integration = await prisma.distributionIntegration.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: "desc" },
  });

  if (!integration) {
    redirect("/gravadora/configuracoes?erro=sem_integracao");
  }

  try {
    let token = decryptSecret(integration.apiKeyEncrypted);
    let profile;
    try {
      profile = await getTooLostProfile(token);
    } catch {
      if (integration.webhookSecretEncrypted) {
        const refresh = decryptSecret(integration.webhookSecretEncrypted);
        token = await refreshStoredAccessToken(integration.id, refresh);
        profile = await getTooLostProfile(token);
      } else {
        throw new Error("Token expirado e sem refresh token salvo.");
      }
    }

    await prisma.distributionIntegration.update({
      where: { id: integration.id },
      data: {
        status: "ACTIVE",
        lastTestStatus: 200,
        lastTestMessage: `Conexão OK: ${profile.email ?? profile.name ?? "Canal de distribuição ativo"}`,
        lastTestedAt: new Date(),
      },
    });
    revalidatePath("/gravadora/configuracoes");
    redirect("/gravadora/configuracoes?sucesso=teste_ok");
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    const msg = err instanceof Error ? err.message : "Falha ao testar conexão";
    await prisma.distributionIntegration.update({
      where: { id: integration.id },
      data: {
        status: "ERROR",
        lastTestStatus: 500,
        lastTestMessage: msg.slice(0, 240),
        lastTestedAt: new Date(),
      },
    });
    revalidatePath("/gravadora/configuracoes");
    redirect("/gravadora/configuracoes?erro=teste_falhou");
  }
}

export async function saveManualDistributionToken(formData: FormData) {
  const staff = await requireLabelStaff();

  const accessToken = String(formData.get("accessToken") || "").trim().replace(/^Bearer\s+/i, "");
  const refreshToken = String(formData.get("refreshToken") || "").trim();

  if (!accessToken || accessToken.length < 16) {
    redirect("/gravadora/configuracoes?erro=token_invalido");
  }

  let profileLabel = "Canal de distribuição autenticado";
  try {
    const profile = await getTooLostProfile(accessToken);
    profileLabel = `Conexão OK: ${profile.email ?? profile.name ?? "Canal de distribuição ativo"}`;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Token recusado pela API";
    await prisma.auditLog.create({
      data: {
        userId: staff.id,
        action: "MANUAL_TOKEN_REJECTED",
        entity: "DistributionIntegration",
        entityId: "manual",
        metadata: { error: msg.slice(0, 200) },
      },
    });
    redirect("/gravadora/configuracoes?erro=token_recusado");
  }

  await prisma.distributionIntegration.updateMany({
    data: { isActive: false },
  });

  const integration = await prisma.distributionIntegration.create({
    data: {
      provider: "Distribuidora parceira",
      environment: "PRODUCTION",
      endpoint: TOOLOST_API_BASE_URL,
      testEndpoint: `${TOOLOST_API_BASE_URL}/me`,
      apiKeyEncrypted: encryptSecret(accessToken),
      webhookSecretEncrypted: encryptSecret(refreshToken || "manual-token"),
      isActive: true,
      status: "ACTIVE",
      lastTestStatus: 200,
      lastTestMessage: profileLabel,
      lastTestedAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "MANUAL_TOKEN_CONNECTED",
      entity: "DistributionIntegration",
      entityId: integration.id,
      metadata: { hasRefreshToken: Boolean(refreshToken) },
    },
  });

  revalidatePath("/gravadora/configuracoes");
  revalidatePath("/gravadora");
  redirect("/gravadora/configuracoes?sucesso=teste_ok");
}
