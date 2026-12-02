import { CheckCircle2, AlertCircle, Upload, Coins } from "lucide-react";
import { importRoyaltyCsvAction, recordManualRoyalty } from "../../actions/financial";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import { formatBRL, formatDateBR, platformLabel } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function LabelRoyaltiesPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string; qtd?: string }>;
}) {
  await requirePermission("ROYALTIES");
  const [params, releases, statements] = await Promise.all([
    searchParams,
    prisma.release.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, artistName: true },
    }),
    prisma.royaltyStatement.findMany({
      orderBy: { periodStart: "desc" },
      take: 40,
      include: {
        release: true,
        participants: true,
      },
    }),
  ]);

  const totalNet = statements.reduce((acc, s) => acc + s.netAmount, 0);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Apuração de Receitas"
        title="Royalties & Rateios Automáticos"
        description="Lance ou importe o CSV de royalties das plataformas. O sistema divide automaticamente pelos splits cadastrados e credita o saldo real de cada artista e compositor."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "csv"
            ? `Importação CSV concluída (${params.qtd || 0} relatório(s) processado(s) e creditado(s) nos saldos dos titulares).`
            : "Relatório de royalties lançado e rateado com sucesso para os titulares!"}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          Não foi possível processar o lançamento. Verifique o lançamento selecionado, datas e valores.
        </div>
      ) : null}

      <div className="grid2">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Lançamento Rápido de Royalties</h2>
              <p>Rateio automático pelos splits da música</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={recordManualRoyalty} className="formStack">
              <div className="field">
                <label htmlFor="releaseId">Lançamento *</label>
                <select id="releaseId" name="releaseId" required>
                  <option value="">Selecione a música...</option>
                  {releases.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} — {r.artistName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGrid3">
                <div className="field">
                  <label htmlFor="platform">Plataforma</label>
                  <select id="platform" name="platform" defaultValue="SPOTIFY">
                    <option value="SPOTIFY">Spotify</option>
                    <option value="APPLE_MUSIC">Apple Music</option>
                    <option value="YOUTUBE_MUSIC">YouTube Music</option>
                    <option value="DEEZER">Deezer</option>
                    <option value="TIKTOK">TikTok</option>
                    <option value="AMAZON_MUSIC">Amazon Music</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="periodStart">Início do período *</label>
                  <input id="periodStart" name="periodStart" type="date" required />
                </div>
                <div className="field">
                  <label htmlFor="periodEnd">Fim do período *</label>
                  <input id="periodEnd" name="periodEnd" type="date" required />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="grossAmount">Receita Bruta (R$)</label>
                  <input id="grossAmount" name="grossAmount" type="number" step="0.01" placeholder="Opcional" />
                </div>
                <div className="field">
                  <label htmlFor="netAmount">Receita Líquida a Ratear (R$) *</label>
                  <input id="netAmount" name="netAmount" type="number" step="0.01" min="0.01" required placeholder="Ex: 5200.00" />
                </div>
              </div>

              <button type="submit" className="btn btnPrimary">
                <Coins size={15} />
                Lançar &amp; Creditar Saldos
              </button>
            </form>
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Importar Relatório CSV</h2>
              <p>Processe várias plataformas e períodos de uma só vez</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={importRoyaltyCsvAction} className="formStack">
              <div className="field">
                <label htmlFor="csvReleaseId">Lançamento correspondente *</label>
                <select id="csvReleaseId" name="releaseId" required>
                  <option value="">Selecione a música...</option>
                  {releases.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} — {r.artistName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="csvFile">Arquivo CSV de royalties *</label>
                <input id="csvFile" name="csvFile" type="file" accept=".csv,text/csv" required />
                <span className="fieldHint">
                  Colunas aceitas: platform, period_start, period_end, gross_amount, net_amount, currency.
                </span>
              </div>

              <button type="submit" className="btn btnSecondary">
                <Upload size={15} />
                Importar CSV &amp; Ratear
              </button>
            </form>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Histórico de Relatórios Consolidados ({statements.length})</h2>
            <p>Total líquido apurado: {formatBRL(totalNet)}</p>
          </div>
        </div>
        <div className="tableWrap">
          {statements.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Lançamento</th>
                  <th>Plataforma</th>
                  <th>Período</th>
                  <th>Rateio (Titulares)</th>
                  <th className="textRight">Líquido</th>
                </tr>
              </thead>
              <tbody>
                {statements.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="cellPrimary">{s.release.title}</span>
                      <span className="cellSub">{s.release.artistName}</span>
                    </td>
                    <td>
                      <span className="badge badgeNeutral">{platformLabel(s.platform)}</span>
                    </td>
                    <td className="tabular" style={{ color: "var(--text-secondary)" }}>
                      {formatDateBR(s.periodStart)} — {formatDateBR(s.periodEnd)}
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                      {s.participants
                        .map((p) => `${p.name} (${p.share}%: ${formatBRL(p.amount)})`)
                        .join(" • ")}
                    </td>
                    <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                      {formatBRL(s.netAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum relatório lançado</h3>
              <p>Lance manualmente ou importe um CSV acima para iniciar os extratos.</p>
            </div>
          )}
        </div>
      </section>
    </LabelShell>
  );
}
