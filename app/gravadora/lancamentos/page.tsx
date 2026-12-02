import Link from "next/link";
import { Music2, UploadCloud, ExternalLink } from "lucide-react";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import {
  formatDateBR,
  releaseStatusBadge,
  releaseStatusLabel,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function LabelReleasesPage() {
  await requirePermission("CATALOGO");
  const releases = await prisma.release.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      assets: true,
      contributors: true,
      platforms: true,
      _count: { select: { royaltyStatements: true, deliveries: true } },
    },
  });

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Catálogo Fonográfico"
        title="Lançamentos & Distribuição Global"
        description="Gerencie todo o catálogo interno da gravadora, acompanhe ISRC/UPC e dispare entregas diretamente para as plataformas digitais."
        actions={
          <Link href="/gravadora/lancamentos/novo" className="btn btnPrimary">
            <UploadCloud size={15} />
            Subir Novo Lançamento
          </Link>
        }
      />

      <section className="panel">
        <div className="tableWrap">
          {releases.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Lançamento / Artista</th>
                  <th>Tipo / Gênero</th>
                  <th>ISRC / UPC</th>
                  <th>Data</th>
                  <th>Splits</th>
                  <th>Status Distribuição</th>
                  <th className="textRight">Ação</th>
                </tr>
              </thead>
              <tbody>
                {releases.map((rel) => {
                  const hasCover = rel.assets.some((a) => a.type === "COVER");
                  return (
                    <tr key={rel.id}>
                      <td>
                        <Link href={`/gravadora/lancamentos/${rel.id}`} className="releaseRowTitle">
                          <span className="releaseThumb">
                            {hasCover ? (
                              <img src={`/api/releases/${rel.id}/cover`} alt={rel.title} />
                            ) : (
                              <Music2 size={18} />
                            )}
                          </span>
                          <span>
                            <span className="cellPrimary">{rel.title}</span>
                            <span className="cellSub">{rel.artistName}</span>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <span className="cellPrimary">{rel.releaseType}</span>
                        <span className="cellSub">{rel.genre}</span>
                      </td>
                      <td className="tabular">
                        <span className="cellPrimary">{rel.isrc || "Automático"}</span>
                        <span className="cellSub">{rel.upc || "UPC Automático"}</span>
                      </td>
                      <td className="tabular">{formatDateBR(rel.releaseDate)}</td>
                      <td>
                        <span className="badge badgeNeutral">
                          {rel.contributors.length} titular(es)
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${releaseStatusBadge(rel.status)}`}>
                          {releaseStatusLabel(rel.status)}
                        </span>
                      </td>
                      <td className="textRight">
                        <Link
                          href={`/gravadora/lancamentos/${rel.id}`}
                          className="btn btnSecondary btnSm"
                        >
                          Gerenciar
                          <ExternalLink size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Catálogo vazio</h3>
              <p>Clique no botão abaixo para subir o primeiro lançamento da Tunix Records.</p>
              <Link href="/gravadora/lancamentos/novo" className="btn btnPrimary">
                <UploadCloud size={15} />
                Subir Novo Lançamento
              </Link>
            </div>
          )}
        </div>
      </section>
    </LabelShell>
  );
}
