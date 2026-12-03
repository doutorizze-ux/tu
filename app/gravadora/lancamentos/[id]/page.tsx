import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Music2,
  Send,
  CheckCircle2,
  AlertCircle,
  Download,
  Save,
  Plus,
  Trash2,
  RefreshCw,
} from "lucide-react";
import {
  addReleaseSplit,
  deleteRelease,
  dispatchReleaseToTooLost,
  removeReleaseSplit,
  syncReleaseStatus,
  updateLabelRelease,
} from "../../../actions/releases";
import { LabelShell, PageHeader } from "../../../components/app-shell";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  formatBRL,
  formatDateBR,
  platformLabel,
  releaseStatusBadge,
  releaseStatusLabel,
  roleLabel,
} from "../../../lib/format";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReleaseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const [release, roster] = await Promise.all([
    prisma.release.findUnique({
      where: { id },
      include: {
        assets: true,
        tracks: { orderBy: { trackNumber: "asc" } },
        contributors: { include: { user: true } },
        platforms: true,
        deliveries: { orderBy: { createdAt: "desc" }, take: 8 },
        royaltyStatements: { orderBy: { periodStart: "desc" }, take: 10 },
        clearances: { include: { beneficiary: true } },
      },
    }),
    prisma.user.findMany({
      where: { roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } } },
      include: { roles: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!release) {
    notFound();
  }

  const hasCover = release.assets.some((a) => a.type === "COVER");
  const masterAsset = release.assets.find((a) => a.type === "MASTER");
  const totalRoyalties = release.royaltyStatements.reduce((acc, s) => acc + s.netAmount, 0);
  const splitTotal = release.contributors.reduce((acc, c) => acc + (c.royaltyShare ?? 0), 0);
  const dateInputVal = release.releaseDate
    ? release.releaseDate.toISOString().slice(0, 10)
    : "";

  return (
    <LabelShell>
      <PageHeader
        eyebrow={`${release.releaseType} • ${release.genre}`}
        title={release.title}
        description={`${release.artistName} • Selo ${release.labelName || "Tunix Records"}`}
        actions={
          <>
            <Link href="/gravadora/lancamentos" className="btn btnSecondary">
              <ArrowLeft size={15} />
              Voltar ao Catálogo
            </Link>
            <a
              href={`/api/releases/${release.id}/export`}
              className="btn btnSecondary"
              target="_blank"
              rel="noreferrer"
            >
              <Download size={15} />
              Exportar JSON
            </a>
            {release.providerReleaseId ? (
              <form action={syncReleaseStatus}>
                <input type="hidden" name="releaseId" value={release.id} />
                <button type="submit" className="btn btnSecondary">
                  <RefreshCw size={15} />
                  Sincronizar Status
                </button>
              </form>
            ) : null}
            <form action={dispatchReleaseToTooLost}>
              <input type="hidden" name="releaseId" value={release.id} />
              <button type="submit" className="btn btnPrimary">
                <Send size={15} />
                {release.status === "SUBMITTED" || release.status === "DELIVERED"
                  ? "Reenviar Distribuição"
                  : "Enviar para Distribuição"}
              </button>
            </form>
          </>
        }
      />

      {query.status === "enviado" || query.status === "sincronizado" ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={17} />
          {query.status === "sincronizado"
            ? "Status, ISRC e UPC sincronizados com a rede de distribuição!"
            : "Lançamento enviado com sucesso para a rede de distribuição global!"}
        </div>
      ) : null}

      {query.status === "atualizado" || query.status === "split_ok" || query.status === "criado" ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={17} />
          {query.status === "atualizado"
            ? "Metadados e arquivos do lançamento atualizados com sucesso!"
            : query.status === "split_ok"
              ? "Divisão de royalties (splits) atualizada com sucesso!"
              : "Lançamento salvo no catálogo da gravadora."}
        </div>
      ) : null}

      {query.status === "config_toolost" ? (
        <div className="alert alertInfo">
          <AlertCircle size={17} />
          Lançamento salvo, mas a rede de distribuição ainda não está conectada.{" "}
          <Link href="/gravadora/configuracoes" style={{ textDecoration: "underline" }}>
            Ativar rede de distribuição
          </Link>
          .
        </div>
      ) : null}

      {query.status === "erro_envio" || query.status === "erro_edicao" ? (
        <div className="alert alertDanger">
          <AlertCircle size={17} />
          {query.status === "erro_edicao"
            ? "Verifique os campos obrigatórios antes de salvar."
            : "O gateway de distribuição retornou um erro ao processar o envio. Confira o histórico abaixo."}
        </div>
      ) : null}

      <div className="gridMainAside">
        <div>
          {/* EDIÇÃO COMPLETA DE METADADOS & ARQUIVOS */}
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Editar Metadados &amp; Arquivos</h2>
                <p>Atualize título, ISRC/UPC, status, capa ou áudio master</p>
              </div>
              <span className={`badge ${releaseStatusBadge(release.status)}`}>
                {releaseStatusLabel(release.status)}
              </span>
            </div>
            <div className="panelBody">
              <div style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 20, flexWrap: "wrap" }}>
                <div className="releaseThumb" style={{ width: 88, height: 88, borderRadius: 12 }}>
                  {hasCover ? (
                    <img src={`/api/releases/${release.id}/cover`} alt={release.title} />
                  ) : (
                    <Music2 size={32} />
                  )}
                </div>
                <div>
                  <span className="cellPrimary" style={{ fontSize: 15 }}>
                    ID de Distribuição: {release.providerReleaseId || "Aguardando envio"}
                  </span>
                  <span className="cellSub">
                    Master atual:{" "}
                    {masterAsset
                      ? `${masterAsset.fileName} (${(masterAsset.sizeBytes / 1024 / 1024).toFixed(1)} MB)`
                      : "Nenhum áudio anexado"}
                  </span>
                </div>
              </div>

              <form action={updateLabelRelease} className="formStack">
                <input type="hidden" name="releaseId" value={release.id} />

                <div className="formGrid">
                  <div className="field">
                    <label htmlFor="title">Título do lançamento *</label>
                    <input id="title" name="title" defaultValue={release.title} required />
                  </div>
                  <div className="field">
                    <label htmlFor="artistName">Artista principal *</label>
                    <input id="artistName" name="artistName" defaultValue={release.artistName} required />
                  </div>
                </div>

                <div className="formGrid3">
                  <div className="field">
                    <label htmlFor="genre">Gênero</label>
                    <input id="genre" name="genre" defaultValue={release.genre} />
                  </div>
                  <div className="field">
                    <label htmlFor="releaseType">Formato</label>
                    <select id="releaseType" name="releaseType" defaultValue={release.releaseType}>
                      <option value="SINGLE">Single</option>
                      <option value="EP">EP</option>
                      <option value="ALBUM">Álbum</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="releaseDate">Data de lançamento</label>
                    <input id="releaseDate" name="releaseDate" type="date" defaultValue={dateInputVal} />
                  </div>
                </div>

                <div className="formGrid3">
                  <div className="field">
                    <label htmlFor="isrc">ISRC</label>
                    <input id="isrc" name="isrc" defaultValue={release.isrc || ""} placeholder="Automático" />
                  </div>
                  <div className="field">
                    <label htmlFor="upc">UPC / EAN</label>
                    <input id="upc" name="upc" defaultValue={release.upc || ""} placeholder="Automático" />
                  </div>
                  <div className="field">
                    <label htmlFor="status">Status operacional</label>
                    <select id="status" name="status" defaultValue={release.status}>
                      <option value="DRAFT">Rascunho</option>
                      <option value="READY">Pronto p/ Envio</option>
                      <option value="SUBMITTED">Em Distribuição</option>
                      <option value="DELIVERED">Publicado</option>
                      <option value="FAILED">Erro no Envio</option>
                    </select>
                  </div>
                </div>

                <div className="formGrid">
                  <div className="field">
                    <label htmlFor="pLine">Linha P</label>
                    <input id="pLine" name="pLine" defaultValue={release.pLine || ""} />
                  </div>
                  <div className="field">
                    <label htmlFor="cLine">Linha C</label>
                    <input id="cLine" name="cLine" defaultValue={release.cLine || ""} />
                  </div>
                </div>

                <div className="formGrid">
                  <div className="field">
                    <label htmlFor="masterFile">Substituir Áudio Master (opcional)</label>
                    <input id="masterFile" name="masterFile" type="file" accept="audio/wav,audio/flac,audio/mpeg" />
                  </div>
                  <div className="field">
                    <label htmlFor="coverFile">Substituir Capa (opcional)</label>
                    <input id="coverFile" name="coverFile" type="file" accept="image/jpeg,image/png,image/webp" />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="notes">Notas internas da produção</label>
                  <textarea id="notes" name="notes" defaultValue={release.notes || ""} />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <button type="submit" className="btn btnPrimary">
                    <Save size={15} />
                    Salvar Alterações do Lançamento
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* TRACKLIST DO LANÇAMENTO (EP / ÁLBUM / SINGLE) */}
          {release.tracks.length > 0 ? (
            <section className="panel">
              <div className="panelHeader">
                <div>
                  <h2>Tracklist ({release.tracks.length} faixa{release.tracks.length > 1 ? "s" : ""})</h2>
                  <p>Faixas cadastradas na ordem de entrega às plataformas</p>
                </div>
              </div>
              <div className="tableWrap">
                <table className="dataTable">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }}>#</th>
                      <th>Faixa</th>
                      <th>ISRC</th>
                      <th>Arquivo Master</th>
                    </tr>
                  </thead>
                  <tbody>
                    {release.tracks.map((tr) => (
                      <tr key={tr.id}>
                        <td className="tabular" style={{ fontWeight: 700, color: "var(--brand-hover)" }}>
                          {String(tr.trackNumber).padStart(2, "0")}
                        </td>
                        <td>
                          <span className="cellPrimary">
                            {tr.title}
                            {tr.versionTitle ? ` (${tr.versionTitle})` : ""}
                          </span>
                          {tr.explicitContent ? <span className="badge badgeDanger">Explícito</span> : null}
                        </td>
                        <td className="tabular" style={{ color: "var(--text-secondary)" }}>
                          {tr.isrc || "Automático"}
                        </td>
                        <td style={{ color: "var(--text-secondary)", fontSize: 12.5 }}>
                          {tr.fileName || "Aguardando áudio"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {/* GESTÃO DE SPLITS */}
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Divisão de Royalties (Splits)</h2>
                <p>Participações vinculadas diretamente ao portal de cada titular</p>
              </div>
              <span className={`badge ${Math.abs(splitTotal - 100) <= 0.01 ? "badgeSuccess" : "badgeWarning"} tabular`}>
                Total: {splitTotal}%
              </span>
            </div>
            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Titular</th>
                    <th>Papel</th>
                    <th>Vínculo Portal</th>
                    <th className="textRight">Percentual</th>
                    <th className="textRight">Remover</th>
                  </tr>
                </thead>
                <tbody>
                  {release.contributors.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="cellPrimary">{c.name}</span>
                        {c.email ? <span className="cellSub">{c.email}</span> : null}
                      </td>
                      <td>
                        <span className="badge badgeNeutral">{roleLabel(c.role)}</span>
                      </td>
                      <td>
                        {c.userId ? (
                          <span className="badge badgeSuccess">Vinculado ao Portal</span>
                        ) : (
                          <span className="badge badgeNeutral">Interno / Selo</span>
                        )}
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 700 }}>
                        {c.royaltyShare ?? 0}%
                      </td>
                      <td className="textRight">
                        <form action={removeReleaseSplit}>
                          <input type="hidden" name="releaseId" value={release.id} />
                          <input type="hidden" name="contributorId" value={c.id} />
                          <button type="submit" className="btn btnGhost btnSm" title="Remover split">
                            <Trash2 size={14} />
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panelBody" style={{ borderTop: "1px solid var(--border-subtle)" }}>
              <form
                action={addReleaseSplit}
                style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
              >
                <input type="hidden" name="releaseId" value={release.id} />
                <div className="field" style={{ flex: 2, minWidth: 180 }}>
                  <label htmlFor="splitUserId">Titular do elenco (ou deixe vazio p/ selo)</label>
                  <select id="splitUserId" name="userId" defaultValue="">
                    <option value="">Outro / Selo (digitar nome)</option>
                    {roster.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({roleLabel(r.roles[0]?.role || "ARTIST")})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ flex: 1.5, minWidth: 140 }}>
                  <label htmlFor="splitName">Nome (se não for elenco)</label>
                  <input id="splitName" name="name" placeholder="Ex: Tunix Records" />
                </div>
                <div className="field" style={{ width: 130 }}>
                  <label htmlFor="splitRole">Papel</label>
                  <select id="splitRole" name="role" defaultValue="COMPOSER">
                    <option value="ARTIST">Artista</option>
                    <option value="COMPOSER">Compositor</option>
                    <option value="PRODUCER">Produtor</option>
                    <option value="LABEL">Gravadora</option>
                  </select>
                </div>
                <div className="field" style={{ width: 95 }}>
                  <label htmlFor="splitShare">%</label>
                  <input id="splitShare" name="royaltyShare" type="number" step="0.5" min="0.5" max="100" required placeholder="20" />
                </div>
                <button type="submit" className="btn btnSecondary">
                  <Plus size={14} />
                  Adicionar
                </button>
              </form>
            </div>
          </section>

          {/* LOG DE ENTREGAS */}
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Histórico de Entregas</h2>
                <p>Log técnico de envios e confirmações da rede de distribuição</p>
              </div>
            </div>
            <div className="tableWrap">
              {release.deliveries.length ? (
                <table className="dataTable">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Status</th>
                      <th>HTTP</th>
                      <th>Retorno</th>
                    </tr>
                  </thead>
                  <tbody>
                    {release.deliveries.map((d) => (
                      <tr key={d.id}>
                        <td className="tabular">{formatDateBR(d.createdAt)}</td>
                        <td>
                          <span
                            className={`badge ${d.status === "SENT" ? "badgeSuccess" : "badgeDanger"}`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="tabular">{d.responseStatus ?? "—"}</td>
                        <td style={{ color: "var(--text-secondary)", fontSize: 12.5 }}>
                          {d.errorMessage || "Pacote aceito pela rede de distribuição."}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Nenhum disparo realizado para distribuição ainda.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div>
          <section className="panel">
            <div className="panelHeader">
              <h2>Resumo Financeiro da Obra</h2>
            </div>
            <div className="panelBody formStack">
              <div>
                <span className="cellSub">Royalties Líquidos Acumulados</span>
                <div className="kpiValue" style={{ fontSize: 24, marginTop: 4 }}>
                  {formatBRL(totalRoyalties)}
                </div>
              </div>
              <Link href="/gravadora/royalties" className="btn btnSecondary btnBlock">
                Lançar / Importar Royalties
              </Link>
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2>Liberações Vinculadas</h2>
            </div>
            <div className="panelBody">
              {release.clearances.length ? (
                <div className="formStack">
                  {release.clearances.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong style={{ fontSize: 13 }}>{c.beneficiary.name}</strong>
                        <span className="tabular" style={{ fontWeight: 700 }}>
                          {formatBRL(c.amount)}
                        </span>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <span className={`badge ${clearanceStatusBadge(c.status)}`}>
                          {clearanceStatusLabel(c.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 13 }}>
                  Nenhum valor de liberação vinculado a este lançamento.
                </p>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2>Plataformas ({release.platforms.length})</h2>
            </div>
            <div className="panelBody" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {release.platforms.map((p) => (
                <span key={p.id} className="badge badgeNeutral">
                  {platformLabel(p.platform)}
                </span>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2>Excluir do Catálogo</h2>
            </div>
            <div className="panelBody formStack">
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>
                Remove permanentemente este lançamento, suas faixas e splits do catálogo interno da gravadora.
              </p>
              <form action={deleteRelease}>
                <input type="hidden" name="releaseId" value={release.id} />
                <button type="submit" className="btn btnDanger btnBlock">
                  <Trash2 size={14} />
                  Excluir Lançamento do Catálogo
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </LabelShell>
  );
}
