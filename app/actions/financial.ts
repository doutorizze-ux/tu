"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireLabelStaff } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { parseRoyaltyImportCsv } from "../lib/royalty-import";

export async function createClearance(formData: FormData) {
  const staff = await requireLabelStaff();

  const title = String(formData.get("title") || "").trim();
  const beneficiaryId = String(formData.get("beneficiaryId") || "").trim();
  const releaseId = String(formData.get("releaseId") || "").trim() || null;
  const type = String(formData.get("type") || "COMPOSICAO").trim();
  const amount = Number(String(formData.get("amount") || "0").replace(",", "."));
  const dueDateRaw = String(formData.get("dueDate") || "").trim();
  const status = String(formData.get("status") || "APROVADO").trim();
  const paymentRef = String(formData.get("paymentRef") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!title || !beneficiaryId || !Number.isFinite(amount) || amount <= 0) {
    redirect("/gravadora/liberacoes?erro=campos");
  }

  const dueDate = dueDateRaw ? new Date(`${dueDateRaw}T12:00:00Z`) : null;
  const paidAt = status === "PAGO" ? new Date() : null;

  const created = await prisma.clearance.create({
    data: {
      title,
      beneficiaryId,
      releaseId,
      type,
      amount,
      dueDate,
      paidAt,
      status,
      paymentRef,
      notes,
    },
  });

  if (status === "PAGO") {
    const beneficiary = await prisma.user.findUnique({
      where: { id: beneficiaryId },
      include: { profile: true },
    });
    await prisma.payout.create({
      data: {
        userId: beneficiaryId,
        amount,
        category: "LIBERACAO",
        method: "PIX",
        pixKeyUsed: beneficiary?.profile?.pixKey || null,
        referenceCode: paymentRef,
        notes: `Liberação: ${title}`,
        registeredById: staff.id,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "CREATE_CLEARANCE",
      entity: "Clearance",
      entityId: created.id,
      metadata: { title, beneficiaryId, amount, status },
    },
  });

  revalidatePath("/gravadora/liberacoes");
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/liberacoes");
  redirect("/gravadora/liberacoes?sucesso=criado");
}

export async function updateClearanceStatus(formData: FormData) {
  const staff = await requireLabelStaff();

  const clearanceId = String(formData.get("clearanceId") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const paymentRef = String(formData.get("paymentRef") || "").trim() || null;

  if (!clearanceId || !status) {
    redirect("/gravadora/liberacoes?erro=campos");
  }

  const existing = await prisma.clearance.findUnique({
    where: { id: clearanceId },
    include: { beneficiary: { include: { profile: true } } },
  });

  if (!existing) {
    redirect("/gravadora/liberacoes?erro=nao_encontrado");
  }

  const becomingPaid = status === "PAGO" && existing.status !== "PAGO";

  await prisma.clearance.update({
    where: { id: clearanceId },
    data: {
      status,
      paymentRef: paymentRef ?? existing.paymentRef,
      paidAt: becomingPaid ? new Date() : existing.paidAt,
    },
  });

  if (becomingPaid) {
    await prisma.payout.create({
      data: {
        userId: existing.beneficiaryId,
        amount: existing.amount,
        category: "LIBERACAO",
        method: "PIX",
        pixKeyUsed: existing.beneficiary.profile?.pixKey || null,
        referenceCode: paymentRef ?? existing.paymentRef,
        notes: `Pagamento de liberação: ${existing.title}`,
        registeredById: staff.id,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_CLEARANCE_STATUS",
      entity: "Clearance",
      entityId: clearanceId,
      metadata: { from: existing.status, to: status, paymentRef },
    },
  });

  revalidatePath("/gravadora/liberacoes");
  revalidatePath("/gravadora/repasses");
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/liberacoes");
  revalidatePath("/portal/repasses");
  redirect("/gravadora/liberacoes?sucesso=atualizado");
}

export async function recordManualRoyalty(formData: FormData) {
  const staff = await requireLabelStaff();

  const releaseId = String(formData.get("releaseId") || "").trim();
  const platform = String(formData.get("platform") || "SPOTIFY").trim().toUpperCase();
  const periodStartRaw = String(formData.get("periodStart") || "").trim();
  const periodEndRaw = String(formData.get("periodEnd") || "").trim();
  const grossAmount = Number(String(formData.get("grossAmount") || "0").replace(",", "."));
  const netAmount = Number(String(formData.get("netAmount") || "0").replace(",", "."));
  const notes = String(formData.get("notes") || "").trim() || null;

  if (
    !releaseId ||
    !periodStartRaw ||
    !periodEndRaw ||
    !Number.isFinite(netAmount) ||
    netAmount <= 0
  ) {
    redirect("/gravadora/royalties?erro=campos");
  }

  const release = await prisma.release.findUnique({
    where: { id: releaseId },
    include: { contributors: true },
  });

  if (!release) {
    redirect("/gravadora/royalties?erro=lancamento");
  }

  const periodStart = new Date(`${periodStartRaw}T00:00:00Z`);
  const periodEnd = new Date(`${periodEndRaw}T23:59:59Z`);

  const participantsData = release.contributors
    .filter((c) => (c.royaltyShare ?? 0) > 0)
    .map((c) => ({
      userId: c.userId,
      name: c.name,
      role: c.role,
      share: c.royaltyShare ?? 0,
      amount: Number(((netAmount * (c.royaltyShare ?? 0)) / 100).toFixed(2)),
      status: "CREDITED",
    }));

  await prisma.$transaction(async (tx) => {
    await tx.royaltyStatement.create({
      data: {
        releaseId,
        platform,
        periodStart,
        periodEnd,
        currency: "BRL",
        grossAmount: Number.isFinite(grossAmount) && grossAmount > 0 ? grossAmount : netAmount,
        netAmount,
        status: "CREDITED",
        source: "Lançamento Manual Escritório",
        notes,
        participants: {
          create: participantsData,
        },
      },
    });

    for (const p of participantsData) {
      if (p.userId && p.amount > 0) {
        await tx.user.update({
          where: { id: p.userId },
          data: { balance: { increment: p.amount } },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        userId: staff.id,
        action: "RECORD_ROYALTY_STATEMENT",
        entity: "Release",
        entityId: releaseId,
        metadata: { platform, netAmount, participantsCount: participantsData.length },
      },
    });
  });

  revalidatePath("/gravadora/royalties");
  revalidatePath("/gravadora/repasses");
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/royalties");
  redirect("/gravadora/royalties?sucesso=lancado");
}

export async function importRoyaltyCsvAction(formData: FormData) {
  const staff = await requireLabelStaff();

  const releaseId = String(formData.get("releaseId") || "").trim();
  const csvFile = formData.get("csvFile") as File | null;

  if (!releaseId || !csvFile || csvFile.size === 0) {
    redirect("/gravadora/royalties?erro=csv");
  }

  const release = await prisma.release.findUnique({
    where: { id: releaseId },
    include: { contributors: true },
  });

  if (!release) {
    redirect("/gravadora/royalties?erro=lancamento");
  }

  const text = await csvFile.text();
  const parsed = parseRoyaltyImportCsv(text, { defaultCurrency: "BRL", defaultSource: csvFile.name });

  if (!parsed.rows.length) {
    redirect("/gravadora/royalties?erro=csv_vazio");
  }

  let imported = 0;

  for (const row of parsed.rows) {
    const exists = await prisma.royaltyStatement.findFirst({
      where: {
        releaseId,
        platform: row.platform,
        periodStart: row.periodStart,
        periodEnd: row.periodEnd,
        currency: row.currency,
      },
    });
    if (exists) continue;

    const participantsData = release.contributors
      .filter((c) => (c.royaltyShare ?? 0) > 0)
      .map((c) => ({
        userId: c.userId,
        name: c.name,
        role: c.role,
        share: c.royaltyShare ?? 0,
        amount: Number(((row.netAmount * (c.royaltyShare ?? 0)) / 100).toFixed(2)),
        status: "CREDITED",
      }));

    await prisma.$transaction(async (tx) => {
      await tx.royaltyStatement.create({
        data: {
          releaseId,
          platform: row.platform,
          periodStart: row.periodStart,
          periodEnd: row.periodEnd,
          currency: row.currency,
          grossAmount: row.grossAmount,
          netAmount: row.netAmount,
          status: "CREDITED",
          source: row.source || csvFile.name,
          notes: row.notes,
          participants: { create: participantsData },
        },
      });

      for (const p of participantsData) {
        if (p.userId && p.amount > 0) {
          await tx.user.update({
            where: { id: p.userId },
            data: { balance: { increment: p.amount } },
          });
        }
      }
    });

    imported += 1;
  }

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "IMPORT_ROYALTY_CSV",
      entity: "Release",
      entityId: releaseId,
      metadata: { fileName: csvFile.name, imported },
    },
  });

  revalidatePath("/gravadora/royalties");
  revalidatePath("/gravadora/repasses");
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/royalties");
  redirect(`/gravadora/royalties?sucesso=csv&qtd=${imported}`);
}

export async function registerInternalPayout(formData: FormData) {
  const staff = await requireLabelStaff();

  const userId = String(formData.get("userId") || "").trim();
  const amount = Number(String(formData.get("amount") || "0").replace(",", "."));
  const category = String(formData.get("category") || "ROYALTIES").trim();
  const method = String(formData.get("method") || "PIX").trim();
  const referenceCode = String(formData.get("referenceCode") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const deductBalance = formData.get("deductBalance") !== "off";

  if (!userId || !Number.isFinite(amount) || amount <= 0) {
    redirect("/gravadora/repasses?erro=campos");
  }

  const beneficiary = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });

  if (!beneficiary) {
    redirect("/gravadora/repasses?erro=usuario");
  }

  if (deductBalance && category === "ROYALTIES" && beneficiary.balance < amount) {
    redirect("/gravadora/repasses?erro=saldo");
  }

  await prisma.$transaction(async (tx) => {
    await tx.payout.create({
      data: {
        userId,
        amount,
        category,
        method,
        pixKeyUsed: beneficiary.profile?.pixKey || null,
        referenceCode,
        notes,
        registeredById: staff.id,
      },
    });

    if (deductBalance && (category === "ROYALTIES" || category === "MISTO")) {
      const nextBalance = Math.max(0, Number((beneficiary.balance - amount).toFixed(2)));
      await tx.user.update({
        where: { id: userId },
        data: { balance: nextBalance },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: staff.id,
        action: "REGISTER_INTERNAL_PAYOUT",
        entity: "User",
        entityId: userId,
        metadata: { amount, category, method, referenceCode },
      },
    });
  });

  revalidatePath("/gravadora/repasses");
  revalidatePath("/gravadora");
  revalidatePath("/portal");
  revalidatePath("/portal/repasses");
  redirect("/gravadora/repasses?sucesso=repasse");
}
