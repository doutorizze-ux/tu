"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireLabelStaff, requirePermission, requirePortalUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { saveReleaseAsset } from "../lib/release-storage";

export async function submitMaterialFromPortal(formData: FormData) {
  const user = await requirePortalUser();

  const title = String(formData.get("title") || "").trim();
  const format = String(formData.get("format") || "SINGLE").trim().toUpperCase();
  const genre = String(formData.get("genre") || "Sertanejo").trim();
  const suggestedDate = String(formData.get("suggestedDate") || "").trim() || null;
  const composersText = String(formData.get("composersText") || "").trim() || null;
  const driveLink = String(formData.get("driveLink") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!title) {
    redirect("/portal/enviar?erro=titulo");
  }

  const created = await prisma.materialSubmission.create({
    data: {
      userId: user.id,
      title,
      format,
      genre,
      suggestedDate,
      composersText,
      driveLink,
      notes,
      status: "RECEBIDO",
    },
  });

  const audioFile = formData.get("audioFile") as File | null;
  const coverFile = formData.get("coverFile") as File | null;

  if (audioFile && audioFile.size > 0) {
    try {
      const saved = await saveReleaseAsset(audioFile, `sub-${created.id}`, "MASTER");
      if (saved) {
        await prisma.materialSubmission.update({
          where: { id: created.id },
          data: {
            audioStorageKey: saved.storageKey,
            audioFileName: saved.fileName,
          },
        });
      }
    } catch (e) {
      console.error("Erro ao salvar áudio da entrega A&R:", e);
    }
  }

  if (coverFile && coverFile.size > 0) {
    try {
      const saved = await saveReleaseAsset(coverFile, `sub-${created.id}`, "COVER");
      if (saved) {
        await prisma.materialSubmission.update({
          where: { id: created.id },
          data: {
            coverStorageKey: saved.storageKey,
            coverFileName: saved.fileName,
          },
        });
      }
    } catch (e) {
      console.error("Erro ao salvar capa da entrega A&R:", e);
    }
  }

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "SUBMIT_AR_MATERIAL",
      entity: "MaterialSubmission",
      entityId: created.id,
      metadata: { title, format, genre },
    },
  });

  revalidatePath("/portal/enviar");
  revalidatePath("/gravadora/entregas");
  redirect("/portal/enviar?sucesso=enviado");
}

export async function updateSubmissionStatus(formData: FormData) {
  const staff = await requirePermission("CATALOGO");

  const submissionId = String(formData.get("submissionId") || "").trim();
  const status = String(formData.get("status") || "").trim().toUpperCase();
  const staffNote = String(formData.get("staffNote") || "").trim() || null;

  if (!submissionId || !status) {
    redirect("/gravadora/entregas");
  }

  await prisma.materialSubmission.update({
    where: { id: submissionId },
    data: { status, staffNote },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_AR_SUBMISSION",
      entity: "MaterialSubmission",
      entityId: submissionId,
      metadata: { status, staffNote },
    },
  });

  revalidatePath("/gravadora/entregas");
  revalidatePath("/portal/enviar");
  redirect("/gravadora/entregas?sucesso=atualizado");
}

export async function convertSubmissionToRelease(formData: FormData) {
  const staff = await requirePermission("CATALOGO");
  const submissionId = String(formData.get("submissionId") || "").trim();

  const sub = await prisma.materialSubmission.findUnique({
    where: { id: submissionId },
    include: { user: { include: { profile: true } } },
  });

  if (!sub) {
    redirect("/gravadora/entregas");
  }

  const settings = await prisma.labelSettings.findUnique({ where: { id: "default" } });
  const currentYear = new Date().getFullYear();
  const labelName = settings?.labelName || "Tunix Records";
  const releaseType = ["SINGLE", "EP", "ALBUM"].includes(sub.format) ? sub.format : "SINGLE";

  const release = await prisma.release.create({
    data: {
      ownerId: staff.id,
      title: sub.title,
      trackTitle: sub.title,
      artistName: sub.user.profile?.displayName || sub.user.name,
      primaryArtistLegalName: sub.user.profile?.fullName || sub.user.name,
      labelName,
      rightsHolderName: settings?.legalName || labelName,
      rightsHolderDocument: settings?.cnpj || null,
      genre: sub.genre,
      language: settings?.defaultLanguage || "pt-BR",
      releaseType,
      releaseDate: sub.suggestedDate ? new Date(`${sub.suggestedDate}T12:00:00Z`) : null,
      pLine: settings?.defaultPLine || `${currentYear} ${labelName}`,
      cLine: settings?.defaultCLine || `${currentYear} ${labelName}`,
      copyrightYear: currentYear,
      territories: settings?.defaultTerritories || "WORLDWIDE",
      masterFileName: sub.audioFileName,
      coverFileName: sub.coverFileName,
      status: "DRAFT",
      notes: [sub.composersText ? `Compositores: ${sub.composersText}` : null, sub.driveLink ? `Link Drive: ${sub.driveLink}` : null, sub.notes]
        .filter(Boolean)
        .join("\n"),
      platforms: {
        create: ["SPOTIFY", "APPLE_MUSIC", "YOUTUBE_MUSIC", "DEEZER", "TIKTOK", "AMAZON_MUSIC"].map(
          (p) => ({ platform: p, status: "PENDING" })
        ),
      },
      contributors: {
        create: [
          {
            userId: sub.userId,
            name: sub.user.name,
            email: sub.user.email,
            role: "ARTIST",
            royaltyShare: 50,
          },
          {
            name: labelName,
            role: "LABEL",
            royaltyShare: 50,
          },
        ],
      },
    },
  });

  if (sub.audioStorageKey && sub.audioFileName) {
    await prisma.releaseAsset.create({
      data: {
        releaseId: release.id,
        type: "MASTER",
        storageKey: sub.audioStorageKey,
        fileName: sub.audioFileName,
        mimeType: sub.audioFileName.toLowerCase().endsWith(".wav") ? "audio/wav" : "audio/flac",
        sizeBytes: 0,
      },
    });
  }

  if (sub.coverStorageKey && sub.coverFileName) {
    await prisma.releaseAsset.create({
      data: {
        releaseId: release.id,
        type: "COVER",
        storageKey: sub.coverStorageKey,
        fileName: sub.coverFileName,
        mimeType: sub.coverFileName.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg",
        sizeBytes: 0,
      },
    });
  }

  await prisma.materialSubmission.update({
    where: { id: sub.id },
    data: {
      status: "CONVERTIDO",
      convertedReleaseId: release.id,
      staffNote: sub.staffNote || "Material aprovado e convertido em lançamento oficial no catálogo.",
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "CONVERT_AR_TO_RELEASE",
      entity: "Release",
      entityId: release.id,
      metadata: { submissionId: sub.id, title: sub.title },
    },
  });

  revalidatePath("/gravadora/entregas");
  revalidatePath("/gravadora/lancamentos");
  redirect(`/gravadora/lancamentos/${release.id}?status=criado`);
}

export async function deleteSubmission(formData: FormData) {
  await requireLabelStaff();
  const submissionId = String(formData.get("submissionId") || "").trim();
  if (submissionId) {
    await prisma.materialSubmission.delete({ where: { id: submissionId } }).catch(() => {});
  }
  revalidatePath("/gravadora/entregas");
  revalidatePath("/portal/enviar");
  redirect("/gravadora/entregas?sucesso=excluido");
}
