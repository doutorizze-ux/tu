"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireLabelStaff } from "../lib/auth";
import {
  buildDistributionPayload,
  getDistributionProviderConfig,
  submitToDistributionPartner,
  syncReleaseWithDistributionPartner,
} from "../lib/distribution-provider";
import { prisma } from "../lib/prisma";
import { prepareReleaseMaster } from "../lib/release-audio-conversion";
import { saveReleaseAsset, saveTrackAudio } from "../lib/release-storage";

const DEFAULT_PLATFORMS = [
  "SPOTIFY",
  "APPLE_MUSIC",
  "YOUTUBE_MUSIC",
  "DEEZER",
  "TIKTOK",
  "AMAZON_MUSIC",
  "INSTAGRAM",
];

type SplitInput = {
  userId?: string | null;
  name: string;
  role: string;
  royaltyShare: number;
  email?: string | null;
};

type TrackInput = {
  title: string;
  versionTitle?: string | null;
  isrc?: string | null;
  explicitContent?: boolean;
};

async function runTooLostDispatch(releaseId: string, staffId: string) {
  const release = await prisma.release.findUnique({
    where: { id: releaseId },
    include: {
      assets: true,
      tracks: { orderBy: { trackNumber: "asc" } },
      contributors: true,
      platforms: true,
    },
  });

  if (!release) {
    return { ok: false, status: "PROVIDER_ERROR" as const, errorMessage: "Lançamento não encontrado." };
  }

  const config = await getDistributionProviderConfig();
  const payload = buildDistributionPayload(release);
  const result = await submitToDistributionPartner(payload);

  await prisma.distributionDelivery.create({
    data: {
      releaseId: release.id,
      provider: config.provider,
      endpoint: config.endpoint || null,
      status: result.ok ? "SENT" : result.status,
      requestPayload: payload as object,
      responseStatus: result.responseStatus ?? null,
      responseBody: result.responseBody ?? null,
      errorMessage: result.errorMessage ?? null,
    },
  });

  if (result.ok) {
    await prisma.release.update({
      where: { id: release.id },
      data: {
        status: "SUBMITTED",
        providerReleaseId: result.providerReleaseId ?? release.providerReleaseId,
        providerTrackId: result.providerTrackId ?? release.providerTrackId,
        isrc: result.isrc ?? release.isrc,
        upc: result.upc ?? release.upc,
      },
    });
  } else {
    await prisma.release.update({
      where: { id: release.id },
      data: { status: result.status === "CONFIG_REQUIRED" ? "READY" : "FAILED" },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: staffId,
      action: result.ok ? "TOOLOST_DISPATCH_OK" : "TOOLOST_DISPATCH_ERROR",
      entity: "Release",
      entityId: release.id,
      metadata: {
        status: result.status,
        providerReleaseId: result.providerReleaseId ?? null,
        errorMessage: result.errorMessage ?? null,
      },
    },
  });

  return result;
}

export async function createLabelRelease(formData: FormData) {
  const staff = await requireLabelStaff();

  const settings = await prisma.labelSettings.findUnique({ where: { id: "default" } });
  const currentYear = new Date().getFullYear();

  const title = String(formData.get("title") || "").trim();
  const trackTitle = String(formData.get("trackTitle") || "").trim() || title;
  const versionTitle = String(formData.get("versionTitle") || "").trim() || null;
  const primaryArtistId = String(formData.get("primaryArtistId") || "").trim();
  const customArtistName = String(formData.get("artistName") || "").trim();
  const genre = String(formData.get("genre") || "Sertanejo").trim();
  const releaseType = String(formData.get("releaseType") || "SINGLE").trim();
  const releaseDateRaw = String(formData.get("releaseDate") || "").trim();
  const explicitContent = formData.get("explicitContent") === "on";
  const notes = String(formData.get("notes") || "").trim() || null;
  const dispatchNow = String(formData.get("submitMode") || "draft") === "dispatch";

  // Opções avançadas (preenchidas automaticamente pelas configurações da gravadora)
  const language = String(formData.get("language") || settings?.defaultLanguage || "pt-BR").trim();
  const labelName = String(formData.get("labelName") || settings?.labelName || "Tunix Records").trim();
  const rightsHolderName = String(
    formData.get("rightsHolderName") || settings?.legalName || labelName
  ).trim();
  const rightsHolderDocument =
    String(formData.get("rightsHolderDocument") || settings?.cnpj || "").trim() || null;
  const pLine = String(
    formData.get("pLine") || settings?.defaultPLine || `${currentYear} ${labelName}`
  ).trim();
  const cLine = String(
    formData.get("cLine") || settings?.defaultCLine || `${currentYear} ${labelName}`
  ).trim();
  const territories = String(
    formData.get("territories") || settings?.defaultTerritories || "WORLDWIDE"
  ).trim();
  const isrc = String(formData.get("isrc") || "").trim() || null;
  const upc = String(formData.get("upc") || "").trim() || null;
  const requestIsrcAssignment = isrc ? false : (settings?.autoAssignIsrc ?? true);
  const requestUpcAssignment = upc ? false : (settings?.autoAssignUpc ?? true);

  let artistName = customArtistName;
  let primaryArtistLegalName: string | null = null;

  if (primaryArtistId) {
    const artistUser = await prisma.user.findUnique({
      where: { id: primaryArtistId },
      include: { profile: true },
    });
    if (artistUser) {
      artistName = artistUser.profile?.displayName || artistUser.name;
      primaryArtistLegalName = artistUser.profile?.fullName || artistUser.name;
    }
  }

  if (!title || !artistName) {
    redirect("/gravadora/lancamentos/novo?erro=campos");
  }

  // Splits enviados como JSON pelo Wizard
  let splits: SplitInput[] = [];
  const splitsRaw = String(formData.get("splitsJson") || "").trim();
  if (splitsRaw) {
    try {
      const parsed = JSON.parse(splitsRaw);
      if (Array.isArray(parsed)) {
        splits = parsed
          .map((item) => ({
            userId: item.userId || null,
            name: String(item.name || "").trim(),
            role: String(item.role || "ARTIST").trim().toUpperCase(),
            royaltyShare: Number(item.royaltyShare || 0),
            email: item.email || null,
          }))
          .filter((item) => item.name && item.royaltyShare > 0);
      }
    } catch {
      splits = [];
    }
  }

  // Se nenhum split foi informado, cria padrão gravadora/artista
  if (splits.length === 0) {
    splits = [
      {
        userId: primaryArtistId || null,
        name: artistName,
        role: "ARTIST",
        royaltyShare: 50,
      },
      {
        userId: null,
        name: labelName,
        role: "LABEL",
        royaltyShare: 50,
      },
    ];
  }

  const selectedPlatforms = formData.getAll("platforms").map(String).filter(Boolean);
  const platformsToSave = selectedPlatforms.length > 0 ? selectedPlatforms : DEFAULT_PLATFORMS;

  const releaseDate = releaseDateRaw ? new Date(`${releaseDateRaw}T12:00:00Z`) : null;

  const release = await prisma.release.create({
    data: {
      ownerId: staff.id,
      title,
      trackTitle,
      versionTitle,
      artistName,
      primaryArtistLegalName,
      labelName,
      rightsHolderName,
      rightsHolderDocument,
      genre,
      language,
      releaseType,
      releaseDate,
      explicitContent,
      pLine,
      cLine,
      copyrightYear: currentYear,
      territories,
      isrc,
      upc,
      requestIsrcAssignment,
      requestUpcAssignment,
      status: dispatchNow ? "READY" : "DRAFT",
      notes,
      platforms: {
        create: platformsToSave.map((p) => ({ platform: p, status: "PENDING" })),
      },
      contributors: {
        create: splits.map((s) => ({
          userId: s.userId || null,
          name: s.name,
          role: s.role,
          royaltyShare: s.royaltyShare,
          email: s.email || null,
        })),
      },
    },
  });

  // Upload opcional de Master e Capa
  const masterFile = formData.get("masterFile") as File | null;
  const coverFile = formData.get("coverFile") as File | null;

  if (masterFile && masterFile.size > 0) {
    try {
      const needsFlac =
        !masterFile.type.includes("wav") &&
        !masterFile.type.includes("flac") &&
        !masterFile.name.toLowerCase().endsWith(".wav") &&
        !masterFile.name.toLowerCase().endsWith(".flac");
      const prepared = needsFlac
        ? ((await prepareReleaseMaster(masterFile, true)) as File)
        : masterFile;
      const saved = await saveReleaseAsset(prepared, release.id, "MASTER");
      if (saved) {
        await prisma.releaseAsset.create({ data: { releaseId: release.id, ...saved } });
        await prisma.release.update({
          where: { id: release.id },
          data: { masterFileName: saved.fileName },
        });
      }
    } catch (e) {
      console.error("Erro ao salvar master:", e);
    }
  }

  if (coverFile && coverFile.size > 0) {
    try {
      const saved = await saveReleaseAsset(coverFile, release.id, "COVER");
      if (saved) {
        await prisma.releaseAsset.create({ data: { releaseId: release.id, ...saved } });
        await prisma.release.update({
          where: { id: release.id },
          data: { coverFileName: saved.fileName },
        });
      }
    } catch (e) {
      console.error("Erro ao salvar capa:", e);
    }
  }

  // Salvar múltiplas faixas (para EP / Álbum) ou faixa única (Single)
  const tracksRaw = String(formData.get("tracksJson") || "").trim();
  let parsedTracks: TrackInput[] = [];
  if (tracksRaw) {
    try {
      const arr = JSON.parse(tracksRaw);
      if (Array.isArray(arr)) {
        parsedTracks = arr
          .map((t) => ({
            title: String(t.title || "").trim(),
            versionTitle: String(t.versionTitle || "").trim() || null,
            isrc: String(t.isrc || "").trim() || null,
            explicitContent: Boolean(t.explicitContent),
          }))
          .filter((t) => t.title);
      }
    } catch {
      parsedTracks = [];
    }
  }

  if (releaseType !== "SINGLE" && parsedTracks.length > 0) {
    for (let idx = 0; idx < parsedTracks.length; idx += 1) {
      const item = parsedTracks[idx];
      const trackNum = idx + 1;
      const trackFile = formData.get(`trackFile_${idx}`) as File | null;
      let savedAudio: Awaited<ReturnType<typeof saveTrackAudio>> = null;
      if (trackFile && trackFile.size > 0) {
        try {
          const needsFlac =
            !trackFile.type.includes("wav") &&
            !trackFile.type.includes("flac") &&
            !trackFile.name.toLowerCase().endsWith(".wav") &&
            !trackFile.name.toLowerCase().endsWith(".flac");
          const prepared = needsFlac
            ? ((await prepareReleaseMaster(trackFile, true)) as File)
            : trackFile;
          savedAudio = await saveTrackAudio(prepared, release.id, trackNum);
        } catch (e) {
          console.error(`Erro ao salvar áudio da faixa ${trackNum}:`, e);
        }
      }

      await prisma.releaseTrack.create({
        data: {
          releaseId: release.id,
          trackNumber: trackNum,
          title: item.title,
          versionTitle: item.versionTitle,
          isrc: item.isrc,
          explicitContent: Boolean(item.explicitContent),
          storageKey: savedAudio?.storageKey ?? null,
          fileName: savedAudio?.fileName ?? null,
          mimeType: savedAudio?.mimeType ?? null,
          sizeBytes: savedAudio?.sizeBytes ?? null,
        },
      });
    }
  } else {
    // Cria faixa 1 padrão para Single
    const masterAsset = await prisma.releaseAsset.findUnique({
      where: { releaseId_type: { releaseId: release.id, type: "MASTER" } },
    });
    await prisma.releaseTrack.create({
      data: {
        releaseId: release.id,
        trackNumber: 1,
        title: trackTitle,
        versionTitle,
        isrc,
        explicitContent,
        storageKey: masterAsset?.storageKey ?? null,
        fileName: masterAsset?.fileName ?? null,
        mimeType: masterAsset?.mimeType ?? null,
        sizeBytes: masterAsset?.sizeBytes ?? null,
      },
    });
  }

  // Valor de Liberação opcional já cadastrado direto no Wizard
  const clearanceBeneficiaryId = String(formData.get("clearanceBeneficiaryId") || "").trim();
  const clearanceAmount = Number(String(formData.get("clearanceAmount") || "0").replace(",", "."));
  const clearanceType = String(formData.get("clearanceType") || "COMPOSICAO").trim();

  if (clearanceBeneficiaryId && Number.isFinite(clearanceAmount) && clearanceAmount > 0) {
    await prisma.clearance.create({
      data: {
        title: `Liberação — ${title}`,
        releaseId: release.id,
        beneficiaryId: clearanceBeneficiaryId,
        type: clearanceType,
        amount: clearanceAmount,
        status: "APROVADO",
        notes: "Registrado automaticamente na criação do lançamento.",
      },
    });
  }

  let dispatchQuery = "criado";
  if (dispatchNow) {
    const res = await runTooLostDispatch(release.id, staff.id);
    dispatchQuery = res.ok ? "enviado" : res.status === "CONFIG_REQUIRED" ? "config_toolost" : "erro_envio";
  }

  revalidatePath("/gravadora/lancamentos");
  revalidatePath("/gravadora");
  redirect(`/gravadora/lancamentos/${release.id}?status=${dispatchQuery}`);
}

export async function dispatchReleaseToTooLost(formData: FormData) {
  const staff = await requireLabelStaff();
  const releaseId = String(formData.get("releaseId") || "").trim();

  if (!releaseId) {
    redirect("/gravadora/lancamentos");
  }

  const res = await runTooLostDispatch(releaseId, staff.id);
  const statusParam = res.ok
    ? "enviado"
    : res.status === "CONFIG_REQUIRED"
      ? "config_toolost"
      : "erro_envio";

  revalidatePath(`/gravadora/lancamentos/${releaseId}`);
  revalidatePath("/gravadora/lancamentos");
  revalidatePath("/gravadora");
  redirect(`/gravadora/lancamentos/${releaseId}?status=${statusParam}`);
}

export async function updateLabelRelease(formData: FormData) {
  const staff = await requireLabelStaff();

  const releaseId = String(formData.get("releaseId") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const artistName = String(formData.get("artistName") || "").trim();
  const genre = String(formData.get("genre") || "").trim();
  const releaseType = String(formData.get("releaseType") || "SINGLE").trim();
  const releaseDateRaw = String(formData.get("releaseDate") || "").trim();
  const isrc = String(formData.get("isrc") || "").trim() || null;
  const upc = String(formData.get("upc") || "").trim() || null;
  const pLine = String(formData.get("pLine") || "").trim() || null;
  const cLine = String(formData.get("cLine") || "").trim() || null;
  const status = String(formData.get("status") || "").trim();
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!releaseId || !title || !artistName) {
    redirect(`/gravadora/lancamentos/${releaseId}?status=erro_edicao`);
  }

  const releaseDate = releaseDateRaw ? new Date(`${releaseDateRaw}T12:00:00Z`) : null;
  const allowedStatuses = ["DRAFT", "READY", "SUBMITTED", "DELIVERED", "FAILED"];

  await prisma.release.update({
    where: { id: releaseId },
    data: {
      title,
      trackTitle: title,
      artistName,
      genre: genre || "Sertanejo",
      releaseType,
      releaseDate,
      isrc,
      upc,
      pLine,
      cLine,
      ...(allowedStatuses.includes(status) ? { status } : {}),
      notes,
    },
  });

  // Atualização opcional de Master / Capa
  const masterFile = formData.get("masterFile") as File | null;
  const coverFile = formData.get("coverFile") as File | null;

  if (masterFile && masterFile.size > 0) {
    const saved = await saveReleaseAsset(masterFile, releaseId, "MASTER");
    if (saved) {
      await prisma.releaseAsset.upsert({
        where: { releaseId_type: { releaseId, type: "MASTER" } },
        update: saved,
        create: { releaseId, ...saved },
      });
      await prisma.release.update({
        where: { id: releaseId },
        data: { masterFileName: saved.fileName },
      });
    }
  }

  if (coverFile && coverFile.size > 0) {
    const saved = await saveReleaseAsset(coverFile, releaseId, "COVER");
    if (saved) {
      await prisma.releaseAsset.upsert({
        where: { releaseId_type: { releaseId, type: "COVER" } },
        update: saved,
        create: { releaseId, ...saved },
      });
      await prisma.release.update({
        where: { id: releaseId },
        data: { coverFileName: saved.fileName },
      });
    }
  }

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "UPDATE_RELEASE",
      entity: "Release",
      entityId: releaseId,
      metadata: { title, status, isrc, upc },
    },
  });

  revalidatePath(`/gravadora/lancamentos/${releaseId}`);
  revalidatePath("/gravadora/lancamentos");
  revalidatePath("/gravadora");
  redirect(`/gravadora/lancamentos/${releaseId}?status=atualizado`);
}

export async function addReleaseSplit(formData: FormData) {
  const staff = await requireLabelStaff();

  const releaseId = String(formData.get("releaseId") || "").trim();
  const userId = String(formData.get("userId") || "").trim() || null;
  const customName = String(formData.get("name") || "").trim();
  const role = String(formData.get("role") || "ARTIST").trim().toUpperCase();
  const royaltyShare = Number(String(formData.get("royaltyShare") || "0").replace(",", "."));

  if (!releaseId || !Number.isFinite(royaltyShare) || royaltyShare <= 0) {
    redirect(`/gravadora/lancamentos/${releaseId}?status=erro_edicao`);
  }

  let name = customName;
  let email: string | null = null;
  if (userId) {
    const u = await prisma.user.findUnique({ where: { id: userId } });
    if (u) {
      name = u.name;
      email = u.email;
    }
  }

  if (!name) {
    redirect(`/gravadora/lancamentos/${releaseId}?status=erro_edicao`);
  }

  await prisma.releaseContributor.create({
    data: { releaseId, userId, name, email, role, royaltyShare },
  });

  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      action: "ADD_RELEASE_SPLIT",
      entity: "Release",
      entityId: releaseId,
      metadata: { name, role, royaltyShare },
    },
  });

  revalidatePath(`/gravadora/lancamentos/${releaseId}`);
  redirect(`/gravadora/lancamentos/${releaseId}?status=split_ok`);
}

export async function removeReleaseSplit(formData: FormData) {
  const staff = await requireLabelStaff();
  const releaseId = String(formData.get("releaseId") || "").trim();
  const contributorId = String(formData.get("contributorId") || "").trim();

  if (contributorId) {
    await prisma.releaseContributor.delete({ where: { id: contributorId } }).catch(() => {});
    await prisma.auditLog.create({
      data: {
        userId: staff.id,
        action: "REMOVE_RELEASE_SPLIT",
        entity: "Release",
        entityId: releaseId,
        metadata: { contributorId },
      },
    });
  }

  revalidatePath(`/gravadora/lancamentos/${releaseId}`);
  redirect(`/gravadora/lancamentos/${releaseId}?status=split_ok`);
}

export async function deleteRelease(formData: FormData) {
  const staff = await requireLabelStaff();
  const releaseId = String(formData.get("releaseId") || "").trim();

  if (releaseId) {
    await prisma.release.delete({ where: { id: releaseId } }).catch(() => {});
    await prisma.auditLog.create({
      data: {
        userId: staff.id,
        action: "DELETE_RELEASE",
        entity: "Release",
        entityId: releaseId,
      },
    });
  }

  revalidatePath("/gravadora/lancamentos");
  revalidatePath("/gravadora");
  redirect("/gravadora/lancamentos");
}

export async function syncReleaseStatus(formData: FormData) {
  const staff = await requireLabelStaff();
  const releaseId = String(formData.get("releaseId") || "").trim();

  const release = await prisma.release.findUnique({ where: { id: releaseId } });
  if (!release || !release.providerReleaseId) {
    redirect(`/gravadora/lancamentos/${releaseId}`);
  }

  try {
    const synced = await syncReleaseWithDistributionPartner(release.providerReleaseId);
    if (synced) {
      const remoteStatus = (synced.status || "").toLowerCase();
      const mappedStatus =
        remoteStatus.includes("live") || remoteStatus.includes("deliver") || remoteStatus.includes("approved")
          ? "DELIVERED"
          : remoteStatus.includes("reject") || remoteStatus.includes("fail")
            ? "FAILED"
            : release.status;

      await prisma.release.update({
        where: { id: release.id },
        data: {
          status: mappedStatus,
          isrc: synced.isrc ?? release.isrc,
          upc: synced.upc ?? release.upc,
          providerTrackId: synced.trackId ?? release.providerTrackId,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: staff.id,
          action: "SYNC_RELEASE_STATUS",
          entity: "Release",
          entityId: release.id,
          metadata: { remoteStatus: synced.status, mappedStatus, isrc: synced.isrc, upc: synced.upc },
        },
      });
    }
    revalidatePath(`/gravadora/lancamentos/${releaseId}`);
    revalidatePath("/gravadora/lancamentos");
    redirect(`/gravadora/lancamentos/${releaseId}?status=sincronizado`);
  } catch {
    redirect(`/gravadora/lancamentos/${releaseId}?status=erro_envio`);
  }
}

