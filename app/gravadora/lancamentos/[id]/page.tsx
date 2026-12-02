import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Music2, Send, CheckCircle2, AlertCircle, Download } from "lucide-react";
import { dispatchReleaseToTooLost } from "../../../actions/releases";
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

  const release = await prisma.release.findUnique({
    where: { id },
    include: {
      assets: true,
      contributors: { include: { user: true } },
      platforms: true,
      deliveries: { orderBy: { createdAt: "desc" }, take: 5 },
      royaltyStatements: { orderBy: { periodStart: "desc" }, take: 10 },
      clearances: { include: { beneficiary: true } },
    },
  });

  if (!release) {
    notFound();
  }

  const hasCover = release.assets.some((a) => a.type === "COVER");
  const masterAsset = release.assets.find((a) => a.type === "MASTER");
  const totalRoyalties = release.royaltyStatements.reduce((acc, s) => acc + s.netAmount, 0);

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
            <form action={dispatchReleaseToTooLost}>
              <input type="hidden" name="releaseId" value={release.id} />
              <button type="submit" className="btn btnPrimary">
                <Send size={15} />
                {release.status === "SUBMITTED" || release.status === "DELIVERED"
                  ? "Reenviar à TooLost"
                  : "Enviar para TooLost"}
              </button>
            </form>
          </>
        }
      />

      {query.status === "enviado" ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={17} />
          Lançamento enviado com sucesso para a API da TooLost!
        </div>
      ) : null}

      {query.status === "criado" ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={17} />
          Lançamento salvo no catálogo da gravadora. Quando quiser, clique em &ldquo;Enviar para TooLost&rdquo;.
        </div>
      ) : null}

      {query.status === "config_toolost" ? (
        <div className="alert alertInfo">
          <AlertCircle size={17} />
          Lançamento salvo, mas a integração OAuth da TooLost ainda não está conectada.{" "}
          <Link href="/gravadora/configuracoes" style={{ textDecoration: "underline" }}>
            Conectar TooLost agora
          </Link>
          .
        </div>
      ) : null}

      {query.status === "erro_envio" ? (
        <div className="alert alertDanger">
          <AlertCircle size={17} />
          A API da TooLost retornou um erro ao processar o envio. Confira os detalhes no histórico de entregas abaixo.
        </div>
      ) : null}

      <div className="gridMainAside">
        <div>
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Metadados &amp; Arquivos</h2>
                <p>Informações enviadas à distribuidora</p>
              </div>
              <span className={`badge ${releaseStatusBadge(release.status)}`}>
                {releaseStatusLabel(release.status)}
              </span>
            </div>
            <div className="panelBody">
              <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div
                  className="releaseThumb"
                  style={{ width: 112, height: 112, borderRadius: 12 }}
                >
                  {hasCover ? (
                    <img src={`/api/releases/${release.id}/cover`} alt={release.title} />
                  ) : (
                    <Music2 size={36} />
                  )}
                </div>

                <div className="formGrid" style={{ flex: 1, minWidth: 240 }}>
                  <div>
                    <span className="cellSub">ISRC</span>
                    <span className="cellPrimary tabular">{release.isrc || "Gerado pela TooLost"}</span>
                  </div>
                  <div>
                    <span className="cellSub">UPC / EAN</span>
                    <span className="cellPrimary tabular">{release.upc || "Gerado pela TooLost"}</span>
                  </div>
                  <div>
                    <span className="cellSub">Data de Lançamento</span>
                    <span className="cellPrimary tabular">{formatDateBR(release.releaseDate)}</span>
                  </div>
                  <div>
                    <span className="cellSub">ID TooLost</span>
                    <span className="cellPrimary tabular">{release.providerReleaseId || "Aguardando envio"}</span>
                  </div>
                  <div>
                    <span className="cellSub">Linha P / Linha C</span>
                    <span className="cellPrimary">
                      ℗ {release.pLine} • © {release.cLine}
                    </span>
                  </div>
                  <div>
                    <span className="cellSub">Arquivo Master</span>
                    <span className="cellPrimary">
                      {masterAsset ? `${masterAsset.fileName} (${(masterAsset.sizeBytes / 1024 / 1024).toFixed(1)} MB)` : "Sem master anexado"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Divisão de Royalties (Splits)</h2>
                <p>Participações vinculadas diretamente ao portal de cada titular</p>
              </div>
            </div>
            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Titular</th>
                    <th>Papel</th>
                    <th>Vínculo Portal</th>
                    <th className="textRight">Percentual</th>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Entregas na API TooLost</h2>
                <p>Log técnico de envios e respostas da distribuidora</p>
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
                          {d.errorMessage || "Pacote aceito pela distribuidora."}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Nenhum disparo realizado para a TooLost ainda.</p>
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
        </div>
      </div>
    </LabelShell>
  );
}
