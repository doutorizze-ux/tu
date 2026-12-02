import Link from "next/link";
import { Music2, UploadCloud, ExternalLink, Search } from "lucide-react";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import {
  formatDateBR,
  releaseStatusBadge,
  releaseStatusLabel,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

const STATUS_FILTERS = [
  { code: "ALL", label: "Todos" },
  { code: "DRAFT", label: "Rascunho" },
  { code: "SUBMITTED", label: "Em Distribuição" },
  { code: "DELIVERED", label: "Publicado" },
  { code: "FAILED", label: "Erro" },
];

export default async function LabelReleasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requirePermission("CATALOGO");
  const params = await searchParams;
  const q = (params.q || "").trim().toLowerCase();
  const statusFilter = (params.status || "ALL").toUpperCase();

  const allReleases = await prisma.release.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      assets: true,
      tracks: true,
      contributors: true,
      platforms: true,
    },
  });

  const releases = allReleases.filter((rel) => {
    const matchesStatus = statusFilter === "ALL" || rel.status === statusFilter;
    const matchesQuery =
      !q ||
      rel.title.toLowerCase().includes(q) ||
      rel.artistName.toLowerCase().includes(q) ||
      (rel.isrc || "").toLowerCase().includes(q) ||
      rel.genre.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Catálogo Fonográfico"
        title="Lançamentos & Distribuição Global"
        description="Gerencie todo o catálogo interno da gravadora (Singles, EPs e Álbuns), acompanhe ISRC/UPC e dispare entregas às plataformas."
        actions={
          <Link href="/gravadora/lancamentos/novo" className="btn btnPrimary">
            <UploadCloud size={15} />
            Subir Novo Lançamento
          </Link>
        }
      />

      <div className="filterBar">
        <form className="filterSearch" method="GET" action="/gravadora/lancamentos">
          {statusFilter !== "ALL" ? (
            <input type="hidden" name="status" value={statusFilter} />
          ) : null}
          <input
            name="q"
            defaultValue={params.q || ""}
            placeholder="Buscar por título, artista, ISRC ou gênero..."
          />
          <button type="submit" className="btn btnSecondary btnSm">
            <Search size={14} />
            Buscar
          </button>
        </form>

        <div className="filterPills">
          {STATUS_FILTERS.map((f) => {
            const href =
              f.code === "ALL"
                ? q
                  ? `/gravadora/lancamentos?q=${encodeURIComponent(params.q || "")}`
                  : "/gravadora/lancamentos"
                : `/gravadora/lancamentos?status=${f.code}${q ? `&q=${encodeURIComponent(params.q || "")}` : ""}`;
            return (
              <Link
                key={f.code}
                href={href}
                className={`filterPill ${statusFilter === f.code ? "filterPillActive" : ""}`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>
      </div>

      <section className="panel">
        <div className="tableWrap">
          {releases.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Lançamento / Artista</th>
                  <th>Formato / Gênero</th>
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
                  const trackCount = rel.tracks.length;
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
                        <span className="cellPrimary">
                          {rel.releaseType}
                          {trackCount > 1 ? ` (${trackCount} faixas)` : ""}
                        </span>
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
              <h3>Nenhum lançamento encontrado</h3>
              <p>
                {q || statusFilter !== "ALL"
                  ? "Tente limpar os filtros de busca acima."
                  : "Clique no botão abaixo para subir o primeiro lançamento da Tunix Records."}
              </p>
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
