"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireLabelAdmin, requirePermission } from "../lib/auth";
import { renderContractVariables } from "../lib/contract-templates";
import { formatBRL, formatDateBR } from "../lib/format";
import { prisma } from "../lib/prisma";

export async function createContractTemplate(formData: FormData) {
  const staff = await requirePermission("CONTRATOS");

  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "PERSONALIZADO").trim().toUpperCase();
  const description = String(formData.get("description") || "").trim() || null;
  const body = String(formData.get("body") || "").trim();

  if (!name || body.length < 30) {
    redirect("/gravadora/contratos?erro=modelo");
  }

  const created = await prisma.contractTemplate.create({
    data: { name, category, description, body, isDefault: false },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "CREATE_CONTRACT_TEMPLATE",
      entity: "ContractTemplate",
      entityId: created.id,
      metadata: { name, category },
    },
  });

  revalidatePath("/gravadora/contratos");
  redirect("/gravadora/contratos?sucesso=modelo");
}

export async function deleteContractTemplate(formData: FormData) {
  const admin = await requireLabelAdmin();
  const templateId = String(formData.get("templateId") || "").trim();

  if (templateId) {
    await prisma.contractTemplate.delete({ where: { id: templateId } }).catch(() => {});
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "DELETE_CONTRACT_TEMPLATE",
        entity: "ContractTemplate",
        entityId: templateId,
      },
    });
  }

  revalidatePath("/gravadora/contratos");
  redirect("/gravadora/contratos?sucesso=modelo_excluido");
}

export async function generateContract(formData: FormData) {
  const staff = await requirePermission("CONTRATOS");

  const mode = String(formData.get("mode") || "template").trim();
  const templateId = String(formData.get("templateId") || "").trim();
  const customBody = String(formData.get("customBody") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const partyUserId = String(formData.get("partyUserId") || "").trim();
  const workTitle = String(formData.get("workTitle") || "").trim() || "Obra / Projeto Musical";
  const amountRaw = String(formData.get("amount") || "").replace(",", ".").trim();
  const artistShareRaw = String(formData.get("artistShare") || "").replace(",", ".").trim();
  const labelShareRaw = String(formData.get("labelShare") || "").replace(",", ".").trim();
  const termMonthsRaw = String(formData.get("termMonths") || "24").trim();
  const status = String(formData.get("status") || "ENVIADO").trim().toUpperCase();

  if (!partyUserId) {
    redirect("/gravadora/contratos?erro=campos");
  }

  const [party, settings, template] = await Promise.all([
    prisma.user.findUnique({
      where: { id: partyUserId },
      include: { profile: true, roles: true },
    }),
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
    mode === "template" && templateId
      ? prisma.contractTemplate.findUnique({ where: { id: templateId } })
      : Promise.resolve(null),
  ]);

  if (!party) {
    redirect("/gravadora/contratos?erro=campos");
  }

  const sourceBody = mode === "custom" ? customBody : template?.body || "";
  if (!sourceBody || sourceBody.length < 20) {
    redirect("/gravadora/contratos?erro=corpo");
  }

  const amount = amountRaw ? Number(amountRaw) : null;
  const artistShare = artistShareRaw ? Number(artistShareRaw) : 50;
  const labelShare = labelShareRaw ? Number(labelShareRaw) : 50;
  const termMonths = Number(termMonthsRaw) || 24;

  const cityState = [party.profile?.city, party.profile?.state].filter(Boolean).join("/") || "Brasil";
  const vars: Record<string, string> = {
    GRAVADORA_RAZAO: settings?.legalName || "Tunix Gravadora e Entretenimento LTDA",
    GRAVADORA_SELO: settings?.labelName || "Tunix Records",
    GRAVADORA_CNPJ: settings?.cnpj || "A informar",
    GRAVADORA_EMAIL: settings?.contactEmail || "contato@tunix.com.br",
    TITULAR_NOME: party.name,
    TITULAR_CIVIL: party.profile?.fullName || party.name,
    TITULAR_CPF: party.profile?.cpf || "A informar",
    TITULAR_EMAIL: party.email,
    TITULAR_TELEFONE: party.profile?.phone || "Não informado",
    TITULAR_CIDADE: cityState,
    TITULAR_PIX: party.profile?.pixKey || "Chave Pix a confirmar",
    OBRA_TITULO: workTitle,
    VALOR: amount && amount > 0 ? formatBRL(amount) : "conforme apuração de royalties",
    PERCENTUAL_TITULAR: String(artistShare),
    PERCENTUAL_GRAVADORA: String(labelShare),
    PRAZO: `${termMonths} (${termMonths === 1 ? "um mês" : "meses"})`,
    DATA_ATUAL: formatDateBR(new Date()),
  };

  const renderedBody = renderContractVariables(sourceBody, vars);
  const code = `TNX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const finalTitle = title || template?.name || `Contrato — ${party.name}`;
  const category = template?.category || "PERSONALIZADO";

  const created = await prisma.contract.create({
    data: {
      code,
      title: finalTitle,
      category,
      partyUserId: party.id,
      workTitle,
      amount: amount && Number.isFinite(amount) ? amount : null,
      artistShare: Number.isFinite(artistShare) ? artistShare : null,
      labelShare: Number.isFinite(labelShare) ? labelShare : null,
      termMonths,
      renderedBody,
      status: ["RASCUNHO", "ENVIADO", "ASSINADO", "CANCELADO"].includes(status) ? status : "ENVIADO",
      signedAt: status === "ASSINADO" ? new Date() : null,
      createdById: staff.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "GENERATE_CONTRACT",
      entity: "Contract",
      entityId: created.id,
      metadata: { code, party: party.name, title: finalTitle },
    },
  });

  revalidatePath("/gravadora/contratos");
  revalidatePath("/portal/contratos");
  redirect(`/contrato/${created.id}`);
}

export async function updateContractStatus(formData: FormData) {
  const staff = await requirePermission("CONTRATOS");

  const contractId = String(formData.get("contractId") || "").trim();
  const status = String(formData.get("status") || "").trim().toUpperCase();

  if (!contractId || !["RASCUNHO", "ENVIADO", "ASSINADO", "CANCELADO"].includes(status)) {
    redirect("/gravadora/contratos");
  }

  await prisma.contract.update({
    where: { id: contractId },
    data: {
      status,
      signedAt: status === "ASSINADO" ? new Date() : undefined,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_CONTRACT_STATUS",
      entity: "Contract",
      entityId: contractId,
      metadata: { status },
    },
  });

  revalidatePath("/gravadora/contratos");
  revalidatePath(`/contrato/${contractId}`);
  revalidatePath("/portal/contratos");
  redirect("/gravadora/contratos?sucesso=status");
}

export async function deleteContract(formData: FormData) {
  const admin = await requireLabelAdmin();
  const contractId = String(formData.get("contractId") || "").trim();

  if (contractId) {
    await prisma.contract.delete({ where: { id: contractId } }).catch(() => {});
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "DELETE_CONTRACT",
        entity: "Contract",
        entityId: contractId,
      },
    });
  }

  revalidatePath("/gravadora/contratos");
  revalidatePath("/portal/contratos");
  redirect("/gravadora/contratos?sucesso=excluido");
}
