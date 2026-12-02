import { Music2 } from "lucide-react";
import { PageHeader, PortalShell } from "../../components/app-shell";
import { requirePortalUser } from "../../lib/auth";
import { formatBRL, formatDateBR, platformLabel, roleLabel } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalRoyaltiesPage() {
  const user = await requirePortalUser();

  const earnings = await prisma.royaltyParticipant.findMany({
    where: { userId: user.id },
    include: {
      statement: {
        include: {
          release: { include: { assets: true } },
        },
      },
    },
    orderBy: { statement: { periodStart: "desc" } },
  });

  const totalEarned = earnings.reduce((acc, e) => acc + e.amount, 0);

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Extrato de Royalties"
        title="Meus Royalties"
        description="Detalhamento completo de cada obra, plataforma digital, competência, percentual de split e valor creditado à sua conta."
      />

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Saldo Atual Disponível</span>
          <div className="kpiValue">{formatBRL(user.balance)}</div>
          <span className="kpiSub">Pronto para repasse pela Tunix</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Total Acumulado Histórico</span>
          <div className="kpiValue">{formatBRL(totalEarned)}</div>
          <span className="kpiSub">Somatório líquido de todos os períodos</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Lançamentos no Extrato</span>
          <div className="kpiValue">{earnings.length}</div>
          <span className="kpiSub">Apurações individuais por plataforma</span>
        </article>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Demonstrativo Detalhado</h2>
            <p>Valores já convertidos em reais (BRL) conforme relatório oficial da distribuidora</p>
          </div>
        </div>
        <div className="tableWrap">
          {earnings.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Obra / Artista</th>
                  <th>Plataforma</th>
                  <th>Período</th>
                  <th>Papel</th>
                  <th className="textRight">Seu Split</th>
                  <th className="textRight">Valor Creditado</th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((e) => {
                  const rel = e.statement.release;
                  const hasCover = rel.assets.some((a) => a.type === "COVER");
                  return (
                    <tr key={e.id}>
                      <td>
                        <div className="releaseRowTitle">
                          <span className="releaseThumb">
                            {hasCover ? (
                              <img src={`/api/releases/${rel.id}/cover`} alt={rel.title} />
                            ) : (
                              <Music2 size={16} />
                            )}
                          </span>
                          <span>
                            <span className="cellPrimary">{rel.title}</span>
                            <span className="cellSub">{rel.artistName}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badgeNeutral">
                          {platformLabel(e.statement.platform)}
                        </span>
                      </td>
                      <td className="tabular" style={{ color: "var(--text-secondary)" }}>
                        {formatDateBR(e.statement.periodStart)} — {formatDateBR(e.statement.periodEnd)}
                      </td>
                      <td>{roleLabel(e.role)}</td>
                      <td className="textRight tabular">{e.share}%</td>
                      <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                        {formatBRL(e.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum royalty registrado ainda</h3>
              <p>Assim que os relatórios mensais das plataformas forem importados pela gravadora, seu extrato aparecerá aqui.</p>
            </div>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
