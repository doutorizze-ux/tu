import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader, PortalShell } from "../../components/app-shell";
import { requirePortalUser } from "../../lib/auth";
import { formatBRL, formatDateBR, payoutCategoryLabel } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalPayoutsPage() {
  const user = await requirePortalUser();

  const payouts = await prisma.payout.findMany({
    where: { userId: user.id },
    orderBy: { paidAt: "desc" },
  });

  const totalPaid = payouts.reduce((acc, p) => acc + p.amount, 0);

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Comprovantes & Histórico"
        title="Repasses Recebidos"
        description="Todos os pagamentos efetuados diretamente pelo escritório da Tunix Records para a sua conta cadastrada."
        actions={
          <Link href="/portal/extrato" className="btn btnSecondary">
            <FileText size={15} />
            Extrato Completo (PDF)
          </Link>
        }
      />

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Total Já Transferido</span>
          <div className="kpiValue">{formatBRL(totalPaid)}</div>
          <span className="kpiSub">{payouts.length} repasse(s) concluído(s)</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Saldo Atual em Conta</span>
          <div className="kpiValue">{formatBRL(user.balance)}</div>
          <span className="kpiSub">Disponível para o próximo repasse</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Chave Pix de Destino</span>
          <div className="kpiValue" style={{ fontSize: 18, marginTop: 4 }}>
            {user.profile?.pixKey || "Não cadastrada"}
          </div>
          <span className="kpiSub">
            {user.profile?.pixType ? `Tipo: ${user.profile.pixType}` : "Fale com o escritório para atualizar"}
          </span>
        </article>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Histórico de Transferências</h2>
            <p>Comprovantes e códigos de referência registrados pelo financeiro</p>
          </div>
        </div>
        <div className="tableWrap">
          {payouts.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Categoria</th>
                  <th>Detalhes / Referência</th>
                  <th>Destino</th>
                  <th className="textRight">Valor Pago</th>
                  <th className="textRight">Recibo</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="tabular">{formatDateBR(p.paidAt)}</td>
                    <td>
                      <span className="badge badgeBrand">{payoutCategoryLabel(p.category)}</span>
                    </td>
                    <td>
                      <span className="cellPrimary">{p.notes || "Repasse financeiro Tunix Records"}</span>
                      {p.referenceCode ? (
                        <span className="cellSub">Ref: {p.referenceCode}</span>
                      ) : null}
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {p.method} {p.pixKeyUsed ? `• ${p.pixKeyUsed}` : ""}
                    </td>
                    <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                      {formatBRL(p.amount)}
                    </td>
                    <td className="textRight">
                      <Link href={`/recibo/${p.id}`} className="btn btnSecondary btnSm">
                        <FileText size={13} />
                        Recibo PDF
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum repasse efetuado ainda</h3>
              <p>Todos os pagamentos realizados pela gravadora ficarão listados aqui para sua conferência.</p>
            </div>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
