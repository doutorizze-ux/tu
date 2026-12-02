import type {
  AuditLog,
  DistributionDelivery,
  Release,
  ReleaseAsset,
  ReleaseContributor,
  ReleasePlatform,
  User,
} from "@prisma/client";
import { buildDistributionPayload } from "./distribution-provider";
import { validateReleasePackage } from "./release-validator";

type ReleaseForExport = Release & {
  assets: ReleaseAsset[];
  contributors: ReleaseContributor[];
  deliveries: DistributionDelivery[];
  owner: User;
  platforms: ReleasePlatform[];
};

export function buildReleaseExport(release: ReleaseForExport, auditLogs: AuditLog[]) {
  const validation = validateReleasePackage(release);
  const splitTotal = release.contributors.reduce(
    (total, contributor) => total + (contributor.royaltyShare ?? 0),
    0
  );

  return {
    export: {
      schema: "tunix.release-package.v2",
      generatedAt: new Date().toISOString(),
    },
    release: {
      id: release.id,
      title: release.title,
      artistName: release.artistName,
      labelName: release.labelName,
      genre: release.genre,
      language: release.language,
      releaseType: release.releaseType,
      releaseDate: release.releaseDate?.toISOString() ?? null,
      isrc: release.isrc,
      upc: release.upc,
      status: release.status,
      notes: release.notes,
      createdAt: release.createdAt.toISOString(),
      updatedAt: release.updatedAt.toISOString(),
    },
    owner: {
      id: release.owner.id,
      name: release.owner.name,
      email: release.owner.email,
    },
    assets: release.assets.map((asset) => ({
      id: asset.id,
      type: asset.type,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      checksum: asset.checksum,
      storageKey: asset.storageKey,
      createdAt: asset.createdAt.toISOString(),
    })),
    platforms: release.platforms.map((platform) => ({
      id: platform.id,
      platform: platform.platform,
      status: platform.status,
      createdAt: platform.createdAt.toISOString(),
    })),
    contributors: release.contributors.map((contributor) => ({
      id: contributor.id,
      userId: contributor.userId,
      name: contributor.name,
      role: contributor.role,
      royaltyShare: contributor.royaltyShare,
      createdAt: contributor.createdAt.toISOString(),
    })),
    splits: {
      total: splitTotal,
      isBalanced: Math.abs(splitTotal - 100) <= 0.01,
    },
    validation: {
      canSubmit: validation.canSubmit,
      blockers: validation.blockers,
      warnings: validation.warnings,
      issues: validation.issues,
    },
    deliveries: release.deliveries.map((d) => ({
      id: d.id,
      provider: d.provider,
      status: d.status,
      responseStatus: d.responseStatus,
      errorMessage: d.errorMessage,
      createdAt: d.createdAt.toISOString(),
    })),
    auditLogs: auditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      metadata: log.metadata,
      createdAt: log.createdAt.toISOString(),
    })),
    distributionPayload: buildDistributionPayload(release),
  };
}

export function exportFileName(title: string, id: string) {
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return `tunix-release-${slug || id}.json`;
}
