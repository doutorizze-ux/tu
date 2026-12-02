import "server-only";

import type {
  Release,
  ReleaseAsset,
  ReleaseContributor,
  ReleasePlatform,
  ReleaseTrack,
} from "@prisma/client";
import { decryptSecret, encryptSecret } from "./crypto-secrets";
import { normalizePlatformValue } from "./platforms";
import { prisma } from "./prisma";
import {
  getTooLostRelease,
  refreshTooLostToken,
  submitTooLostDistribution,
  TooLostDistributionError,
  TooLostHttpError,
} from "./toolost";

type ReleaseWithRelations = Release & {
  assets?: ReleaseAsset[];
  tracks?: ReleaseTrack[];
  contributors: ReleaseContributor[];
  platforms: ReleasePlatform[];
};

export type PartnerDeliveryResult = {
  ok: boolean;
  status: "CONFIG_REQUIRED" | "SENT" | "PROVIDER_ERROR";
  responseStatus?: number;
  responseBody?: string;
  errorMessage?: string;
  providerReleaseId?: string;
  providerTrackId?: string | null;
  isrc?: string | null;
  upc?: string | null;
};

export function buildDistributionPayload(release: ReleaseWithRelations) {
  return {
    externalReleaseId: release.id,
    providerReleaseId: release.providerReleaseId,
    title: release.title,
    trackTitle: release.trackTitle ?? release.title,
    versionTitle: release.versionTitle,
    artistName: release.artistName,
    primaryArtistLegalName: release.primaryArtistLegalName,
    labelName: release.labelName,
    rightsHolder: {
      name: release.rightsHolderName,
      document: release.rightsHolderDocument,
    },
    genre: release.genre,
    language: release.language,
    releaseType: release.releaseType,
    releaseDate: release.releaseDate?.toISOString() ?? null,
    explicitContent: release.explicitContent,
    copyright: {
      pLine: release.pLine,
      cLine: release.cLine,
      year: release.copyrightYear,
    },
    territories: release.territories,
    previewStartSec: release.previewStartSec,
    identifiers: {
      isrc: release.isrc,
      upc: release.upc,
      requestIsrcAssignment: release.requestIsrcAssignment,
      requestUpcAssignment: release.requestUpcAssignment,
    },
    files: {
      master: release.assets?.find((asset) => asset.type === "MASTER") ?? null,
      cover: release.assets?.find((asset) => asset.type === "COVER") ?? null,
      legacyMasterFileName: release.masterFileName,
      legacyCoverFileName: release.coverFileName,
    },
    tracks: (release.tracks ?? [])
      .slice()
      .sort((a, b) => a.trackNumber - b.trackNumber)
      .map((t) => ({
        trackNumber: t.trackNumber,
        title: t.title,
        versionTitle: t.versionTitle,
        isrc: t.isrc,
        explicitContent: t.explicitContent,
        audio:
          t.storageKey && t.fileName && t.mimeType
            ? {
                storageKey: t.storageKey,
                fileName: t.fileName,
                mimeType: t.mimeType,
              }
            : null,
      })),
    platforms: release.platforms.map((item) => normalizePlatformValue(item.platform)),
    contributors: release.contributors.map((item) => ({
      name: item.name,
      role: item.role,
      royaltyShare: item.royaltyShare,
    })),
  };
}

export async function getDistributionProviderConfig() {
  const integration = await prisma.distributionIntegration.findFirst({
    where: { isActive: true, provider: { not: "PUBLIC_DISTRIBUTION_ENABLED" } },
    orderBy: { updatedAt: "desc" },
  });

  if (integration) {
    return {
      provider: integration.provider,
      environment: integration.environment,
      endpoint: integration.endpoint,
      apiKey: decryptSecret(integration.apiKeyEncrypted),
      refreshToken: integration.webhookSecretEncrypted
        ? decryptSecret(integration.webhookSecretEncrypted)
        : "",
      integrationId: integration.id,
    };
  }

  return {
    provider: process.env.DISTRIBUTION_PROVIDER_NAME || "UNCONFIGURED_PROVIDER",
    environment: "ENV",
    endpoint: process.env.DISTRIBUTION_PROVIDER_ENDPOINT || "",
    apiKey: process.env.DISTRIBUTION_PROVIDER_API_KEY || "",
    refreshToken: "",
    integrationId: null,
  };
}

export async function refreshStoredAccessToken(integrationId: string, refreshToken: string) {
  const refreshed = await refreshTooLostToken(refreshToken);
  await prisma.distributionIntegration.update({
    where: { id: integrationId },
    data: {
      apiKeyEncrypted: encryptSecret(refreshed.access_token),
      webhookSecretEncrypted: encryptSecret(refreshed.refresh_token || refreshToken),
      status: "ACTIVE",
      lastTestStatus: 200,
      lastTestMessage: "Canal de distribuição renovado automaticamente.",
      lastTestedAt: new Date(),
    },
  });
  return refreshed.access_token;
}

function isAuthExpiredError(error: unknown) {
  if (error instanceof TooLostHttpError && error.status === 401) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    msg.includes("401") ||
    msg.includes("unauthenticated") ||
    msg.includes("expired") ||
    msg.includes("unauthorized")
  );
}

export async function submitToDistributionPartner(payload: unknown): Promise<PartnerDeliveryResult> {
  const config = await getDistributionProviderConfig();

  if (!config.endpoint || !config.apiKey) {
    return {
      ok: false,
      status: "CONFIG_REQUIRED",
      errorMessage: "Canal de distribuição ainda não autenticado em Configurações.",
    };
  }

  const runSubmit = async (token: string) => {
    const result = await submitTooLostDistribution(
      token,
      payload as ReturnType<typeof buildDistributionPayload>,
      config.endpoint
    );
    return {
      ok: true,
      status: "SENT" as const,
      responseStatus: result.status,
      responseBody: result.responseBody,
      providerReleaseId: String(result.releaseId),
      providerTrackId: result.trackId,
      isrc: result.isrc,
      upc: result.upc,
    };
  };

  try {
    return await runSubmit(config.apiKey);
  } catch (error) {
    if (isAuthExpiredError(error) && config.integrationId && config.refreshToken) {
      try {
        const newToken = await refreshStoredAccessToken(config.integrationId, config.refreshToken);
        return await runSubmit(newToken);
      } catch (retryError) {
        return {
          ok: false,
          status: "PROVIDER_ERROR",
          errorMessage:
            retryError instanceof Error ? retryError.message : "Erro após renovar token.",
          providerReleaseId:
            retryError instanceof TooLostDistributionError
              ? String(retryError.releaseId)
              : undefined,
        };
      }
    }

    return {
      ok: false,
      status: "PROVIDER_ERROR",
      errorMessage:
        error instanceof Error
          ? error.message
          : "Falha na comunicação com a rede de distribuição.",
      providerReleaseId:
        error instanceof TooLostDistributionError ? String(error.releaseId) : undefined,
    };
  }
}

export async function syncReleaseWithDistributionPartner(providerReleaseId: string) {
  const config = await getDistributionProviderConfig();
  const numericId = Number(providerReleaseId);
  if (!config.apiKey || !Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  try {
    return await getTooLostRelease(config.apiKey, numericId, config.endpoint);
  } catch (error) {
    if (isAuthExpiredError(error) && config.integrationId && config.refreshToken) {
      const newToken = await refreshStoredAccessToken(config.integrationId, config.refreshToken);
      return await getTooLostRelease(newToken, numericId, config.endpoint);
    }
    throw error;
  }
}
