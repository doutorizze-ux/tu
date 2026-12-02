import Link from "next/link";
import { Wallet, FileCheck2, Receipt, Coins, Music2, FileText } from "lucide-react";
import { PageHeader, PortalShell } from "../components/app-shell";
import { MonthlyBarChart, type MonthlyDatum } from "../components/monthly-chart";
import { requirePortalUser } from "../lib/auth";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  formatBRL,
  formatDateBR,
  formatMonthYear,
  platformLabel,
  roleLabel,
} from "../lib/format";
import { prisma } from "../lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalOverviewPage() {
  const user = await requirePortalUser();

  const [royaltyItems, clearances, payouts] = await Promise.all([
    prisma.royaltyParticipant.findMany({
      where: { userId: user.id },
      include: {
        statement: {
          include: {
            release: { include: { assets: true } },
          },
        },
      },
      orderBy: { statement: { periodStart: "desc" } },
    }),
    prisma.clearance.findMany({
      where: { beneficiaryId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payout.findMany({
      where: { userId: user.id },
      orderBy: { paidAt: "desc" },
    }),
  ]);

  const totalRoyaltiesEarned = royaltyItems.reduce((acc, r) => acc + r.amount, 0);
  const openClearances = clearances.filter((c) =>
    ["EM_NEGOCIACAO", "APROVADO", "AGENDADO"].includes(c.status)
  );
  const openClearancesTotal = openClearances.reduce((acc, c) => acc + c.amount, 0);
  const totalReceived = payouts.reduce((acc, p) => acc + p.amount, 0);

  // Evolução mensal dos royalties deste titular
  const monthlyMap = new Map<string, number>();
  const chronological = [...royaltyItems].reverse();
  for (const r of chronological) {
    const label = formatMonthYear(r.statement.periodStart);
    monthlyMap.set(label, (monthlyMap.get(label) ?? 0) + r.amount);
  }
  const chartData: MonthlyDatum[] = Array.from(monthlyMap.entries())
    .slice(-6)
    .map(([label, value]) => ({ label, value }));

  const primaryRole = user.roles[0]?.role ?? "ARTIST";

  return (
    <PortalShell>
      <PageHeader
        eyebrow={`Portal do ${roleLabel(primaryRole)} • Tunix Records`}
        title={`Olá, ${user.name}`}
        description="Acompanhe com total transparência seu saldo de royalties, valores de liberação combinados e histórico de repasses efetuados pela gravadora."
        actions={
          <Link href="/portal/extrato" className="btn btnPrimary">
            <FileText size={15} />
            Extrato Oficial (PDF)
          </Link>
        }
      />

      <section className="kpiGrid">
        <article className="kpiCard kpiCardAccent">
          <div className="kpiTop">
            <span className="kpiLabel">Saldo de Royalties Disponível</span>
            <span className="kpiIcon">
              <Wallet size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(user.balance)}</div>
          <span className="kpiSub">Aguardando próximo ciclo de repasse interno</span>
        </article>

        <article className="kpiCard kpiCardGold">
          <div className="kpiTop">
            <span className="kpiLabel">Liberações a Receber</span>
            <span className="kpiIcon">
              <FileCheck2 size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(openClearancesTotal)}</div>
          <span className="kpiSub">{openClearances.length} acordo(s) em aberto ou agendado(s)</span>
        </article>

        <article className="kpiCard">
          <div className="kpiTop">
            <span className="kpiLabel">Total Acumulado em Royalties</span>
            <span className="kpiIcon">
              <Coins size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(totalRoyaltiesEarned)}</div>
          <span className="kpiSub">{royaltyItems.length} lançamento(s) de extrato</span>
        </article>

        <article className="kpiCard">
          <div className="kpiTop">
            <span className="kpiLabel">Total Já Recebido</span>
            <span className="kpiIcon">
              <Receipt size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(totalReceived)}</div>
          <span className="kpiSub">{payouts.length} repasse(s) pago(s) pela Tunix</span>
        </article>
      </section>

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Evolução Mensal dos Seus Royalties</h2>
              <p>Valores líquidos apurados na sua participação</p>
            </div>
            <Link href="/portal/royalties" className="btn btnGhost btnSm">
              Extrato completo
            </Link>
          </div>
          <div className="panelBody">
            <MonthlyBarChart data={chartData} />
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Conta de Recebimento</h2>
              <p>Repasses realizados diretamente pelo escritório</p>
            </div>
          </div>
          <div className="panelBody formStack">
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span className="cellSub">Chave Pix cadastrada</span>
              <span className="cellPrimary" style={{ marginTop: 4, fontSize: 15 }}>
                {user.profile?.pixKey || "Ainda não cadastrada"}
              </span>
              {user.profile?.pixType ? (
                <span className="cellSub" style={{ marginTop: 2 }}>
                  Tipo: {user.profile.pixType}
                </span>
              ) : null}
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.55 }}>
              Os repasses de royalties e liberações são transferidos diretamente pelo financeiro da{" "}
              <strong>Tunix Records</strong> para a chave acima. Caso precise alterar seus dados bancários, fale com o escritório.
            </p>
          </div>
        </section>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Últimos Royalties Creditados</h2>
              <p>Resumo por obra e plataforma</p>
            </div>
            <Link href="/portal/royalties" className="btn btnGhost btnSm">
              Ver todos
            </Link>
          </div>
          <div className="tableWrap">
            {royaltyItems.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Obra / Plataforma</th>
                    <th>Split</th>
                    <th className="textRight">Seu Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {royaltyItems.slice(0, 5).map((r) => {
                    const rel = r.statement.release;
                    const hasCover = rel.assets.some((a) => a.type === "COVER");
                    return (
                      <tr key={r.id}>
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
                              <span className="cellSub">
                                {platformLabel(r.statement.platform)} • {formatMonthYear(r.statement.periodStart)}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="tabular">{r.share}%</td>
                        <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                          {formatBRL(r.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <p>Seus extratos de royalties aparecerão aqui assim que os relatórios forem fechados.</p>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Valores de Liberação</h2>
              <p>Acordos combinados com a gravadora</p>
            </div>
            <Link href="/portal/liberacoes" className="btn btnGhost btnSm">
              Ver todos
            </Link>
          </div>
          <div className="tableWrap">
            {clearances.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Acordo</th>
                    <th>Status</th>
                    <th className="textRight">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {clearances.slice(0, 5).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="cellPrimary">{c.title}</span>
                        <span className="cellSub">
                          {c.paidAt ? `Pago em ${formatDateBR(c.paidAt)}` : `Prev. ${formatDateBR(c.dueDate)}`}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${clearanceStatusBadge(c.status)}`}>
                          {clearanceStatusLabel(c.status)}
                        </span>
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 700 }}>
                        {formatBRL(c.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <p>Nenhum valor de liberação registrado para a sua conta.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
