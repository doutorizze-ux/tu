import { PageHeader, PortalShell } from "../../components/app-shell";
import { requirePortalUser } from "../../lib/auth";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  clearanceTypeLabel,
  formatBRL,
  formatDateBR,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalClearancesPage() {
  const user = await requirePortalUser();

  const clearances = await prisma.clearance.findMany({
    where: { beneficiaryId: user.id },
    include: { release: true },
    orderBy: { createdAt: "desc" },
  });

  const openTotal = clearances
    .filter((c) => ["EM_NEGOCIACAO", "APROVADO", "AGENDADO"].includes(c.status))
    .reduce((acc, c) => acc + c.amount, 0);
  const paidTotal = clearances
    .filter((c) => c.status === "PAGO")
    .reduce((acc, c) => acc + c.amount, 0);

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Acordos & Liberações"
        title="Valores de Liberação"
        description="Consulte todos os valores combinados com a Tunix Records referentes a liberações de composições, fonogramas, adiantamentos ou participações."
      />

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardGold">
          <span className="kpiLabel">A Receber / Agendado</span>
          <div className="kpiValue">{formatBRL(openTotal)}</div>
          <span className="kpiSub">Valores aprovados ou em programação</span>
        </article>
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Total Já Recebido em Liberações</span>
          <div className="kpiValue">{formatBRL(paidTotal)}</div>
          <span className="kpiSub">Quitados pela gravadora</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Total de Acordos</span>
          <div className="kpiValue">{clearances.length}</div>
          <span className="kpiSub">Histórico completo registrado</span>
        </article>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Meus Acordos de Liberação</h2>
            <p>Status atualizado em tempo real pelo financeiro da gravadora</p>
          </div>
        </div>
        <div className="tableWrap">
          {clearances.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Obra / Descrição</th>
                  <th>Tipo</th>
                  <th>Previsão / Pagamento</th>
                  <th>Status</th>
                  <th className="textRight">Valor Combinado</th>
                </tr>
              </thead>
              <tbody>
                {clearances.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="cellPrimary">{c.title}</span>
                      {c.notes ? <span className="cellSub">{c.notes}</span> : null}
                      {c.paymentRef ? (
                        <span className="cellSub">Comprovante / Ref: {c.paymentRef}</span>
                      ) : null}
                    </td>
                    <td>
                      <span className="badge badgeNeutral">{clearanceTypeLabel(c.type)}</span>
                    </td>
                    <td className="tabular" style={{ color: "var(--text-secondary)" }}>
                      {c.paidAt
                        ? `Pago em ${formatDateBR(c.paidAt)}`
                        : c.dueDate
                          ? `Prev. ${formatDateBR(c.dueDate)}`
                          : "A definir"}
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
              <h3>Nenhum valor de liberação registrado</h3>
              <p>Quando a gravadora registrar um acordo de liberação para você, ele aparecerá aqui com status e comprovante.</p>
            </div>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
