import Link from "next/link";
import {
  Disc3,
  Coins,
  FileCheck2,
  ArrowUpRight,
  UploadCloud,
  Music2,
  Users,
} from "lucide-react";
import { LabelShell, PageHeader } from "../components/app-shell";
import { MonthlyBarChart, type MonthlyDatum } from "../components/monthly-chart";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  formatBRL,
  formatDateBR,
  formatMonthYear,
  releaseStatusBadge,
  releaseStatusLabel,
} from "../lib/format";
import { prisma } from "../lib/prisma";

export const dynamic = "force-dynamic";

export default async function LabelDashboardPage() {
  const [
    releases,
    statements,
    clearances,
    rosterWithBalance,
    payoutsTotal,
    tooLostIntegration,
  ] = await Promise.all([
    prisma.release.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { assets: true, contributors: true },
    }),
    prisma.royaltyStatement.findMany({
      orderBy: { periodStart: "asc" },
    }),
    prisma.clearance.findMany({
      orderBy: { createdAt: "desc" },
      include: { beneficiary: true, release: true },
    }),
    prisma.user.findMany({
      where: {
        roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } },
      },
      select: { id: true, name: true, balance: true },
    }),
    prisma.payout.aggregate({ _sum: { amount: true } }),
    prisma.distributionIntegration.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const totalNetRoyalties = statements.reduce((acc, s) => acc + s.netAmount, 0);
  const totalBalanceOwed = rosterWithBalance.reduce((acc, u) => acc + u.balance, 0);
  const openClearances = clearances.filter((c) =>
    ["EM_NEGOCIACAO", "APROVADO", "AGENDADO"].includes(c.status)
  );
  const openClearancesAmount = openClearances.reduce((acc, c) => acc + c.amount, 0);
  const totalPaidOut = payoutsTotal._sum.amount ?? 0;

  // Agrupamento mensal para gráfico
  const monthlyMap = new Map<string, number>();
  for (const s of statements) {
    const key = formatMonthYear(s.periodStart);
    monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + s.netAmount);
  }
  const chartData: MonthlyDatum[] = Array.from(monthlyMap.entries())
    .slice(-6)
    .map(([label, value]) => ({ label, value }));

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Operação Interna"
        title="Visão Executiva da Gravadora"
        description="Acompanhe o desempenho do catálogo, entregas nas plataformas, valores de liberação e repasses ao elenco."
        actions={
          <>
            <Link href="/gravadora/liberacoes" className="btn btnSecondary">
              <FileCheck2 size={15} />
              Nova Liberação
            </Link>
            <Link href="/gravadora/lancamentos/novo" className="btn btnPrimary">
              <UploadCloud size={15} />
              Subir Lançamento
            </Link>
          </>
        }
      />

      <section className="kpiGrid">
        <article className="kpiCard kpiCardAccent">
          <div className="kpiTop">
            <span className="kpiLabel">Receita Líquida (Royalties)</span>
            <span className="kpiIcon">
              <Coins size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(totalNetRoyalties)}</div>
          <span className="kpiSub">{statements.length} relatórios consolidados</span>
        </article>

        <article className="kpiCard kpiCardGold">
          <div className="kpiTop">
            <span className="kpiLabel">Saldos a Repassar (Elenco)</span>
            <span className="kpiIcon">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(totalBalanceOwed)}</div>
          <span className="kpiSub">
            {formatBRL(totalPaidOut)} já repassados pelo escritório
          </span>
        </article>

        <article className="kpiCard">
          <div className="kpiTop">
            <span className="kpiLabel">Liberações em Aberto</span>
            <span className="kpiIcon">
              <FileCheck2 size={16} />
            </span>
          </div>
          <div className="kpiValue">{formatBRL(openClearancesAmount)}</div>
          <span className="kpiSub">{openClearances.length} acordos pendentes/agendados</span>
        </article>

        <article className="kpiCard">
          <div className="kpiTop">
            <span className="kpiLabel">Catálogo &amp; Distribuição</span>
            <span className="kpiIcon">
              <Disc3 size={16} />
            </span>
          </div>
          <div className="kpiValue">{releases.length}</div>
          <span className="kpiSub">
            {tooLostIntegration
              ? "Rede de distribuição ativa"
              : "Ative a rede em Configurações"}
          </span>
        </article>
      </section>

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Evolução de Royalties do Catálogo</h2>
              <p>Receita líquida mensal registrada nas plataformas digitais</p>
            </div>
            <Link href="/gravadora/royalties" className="btn btnGhost btnSm">
              Ver extratos
            </Link>
          </div>
          <div className="panelBody">
            <MonthlyBarChart data={chartData} />
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Elenco com Saldo Disponível</h2>
              <p>Titulares prontos para repasse interno</p>
            </div>
            <Link href="/gravadora/repasses" className="btn btnGhost btnSm">
              Repassar
            </Link>
          </div>
          <div className="tableWrap">
            {rosterWithBalance.length ? (
              <table className="dataTable">
                <tbody>
                  {rosterWithBalance.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <span className="cellPrimary">{member.name}</span>
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 600 }}>
                        {formatBRL(member.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <Users size={22} />
                <p>Nenhum artista ou compositor cadastrado ainda.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Lançamentos Recentes</h2>
              <p>Últimas obras cadastradas pelo escritório</p>
            </div>
            <Link href="/gravadora/lancamentos" className="btn btnGhost btnSm">
              Ver catálogo
            </Link>
          </div>
          <div className="tableWrap">
            {releases.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Obra / Artista</th>
                    <th>ISRC</th>
                    <th>Status</th>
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
                              <span className="cellSub">{rel.artistName} • {rel.genre}</span>
                            </span>
                          </Link>
                        </td>
                        <td className="tabular" style={{ color: "var(--text-secondary)" }}>
                          {rel.isrc || "Automático"}
                        </td>
                        <td>
                          <span className={`badge ${releaseStatusBadge(rel.status)}`}>
                            {releaseStatusLabel(rel.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <h3>Nenhum lançamento ainda</h3>
                <p>Suba a primeira música da gravadora em menos de 1 minuto.</p>
                <Link href="/gravadora/lancamentos/novo" className="btn btnPrimary btnSm">
                  Subir Lançamento
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Valores de Liberação Recentes</h2>
              <p>Acordos combinados com artistas e compositores</p>
            </div>
            <Link href="/gravadora/liberacoes" className="btn btnGhost btnSm">
              Gerenciar
            </Link>
          </div>
          <div className="tableWrap">
            {clearances.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Acordo / Titular</th>
                    <th>Status</th>
                    <th className="textRight">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {clearances.slice(0, 6).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="cellPrimary">{c.title}</span>
                        <span className="cellSub">
                          {c.beneficiary.name} • Prev. {formatDateBR(c.dueDate)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${clearanceStatusBadge(c.status)}`}>
                          {clearanceStatusLabel(c.status)}
                        </span>
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 600 }}>
                        {formatBRL(c.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <h3>Sem liberações cadastradas</h3>
                <p>Registre valores combinados de liberação para dar visibilidade ao titular.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
