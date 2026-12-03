import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader, PortalShell } from "../../components/app-shell";
import { requirePortalUser } from "../../lib/auth";
import { formatBRL, formatDateBR } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

function contractBadge(status: string) {
  switch (status) {
    case "ASSINADO":
      return "badgeSuccess";
    case "ENVIADO":
      return "badgeBrand";
    case "CANCELADO":
      return "badgeDanger";
    default:
      return "badgeNeutral";
  }
}

export default async function PortalContractsPage() {
  const user = await requirePortalUser();

  const contracts = await prisma.contract.findMany({
    where: {
      partyUserId: user.id,
      status: { not: "RASCUNHO" },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Documentos Jurídicos"
        title="Meus Contratos"
        description="Consulte e baixe em PDF timbrado todos os contratos e termos de liberação emitidos pela Tunix Records para você."
      />

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Instrumentos Emitidos ({contracts.length})</h2>
            <p>Documentos oficiais vinculados à sua conta</p>
          </div>
        </div>
        <div className="tableWrap">
          {contracts.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Protocolo / Documento</th>
                  <th>Obra / Projeto</th>
                  <th>Status</th>
                  <th className="textRight">Documento</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="cellPrimary">{c.title}</span>
                      <span className="cellSub tabular">
                        {c.code} • Emitido em {formatDateBR(c.createdAt)}
                      </span>
                    </td>
                    <td>
                      <span className="cellPrimary">{c.workTitle || "—"}</span>
                      {c.amount ? <span className="cellSub tabular">{formatBRL(c.amount)}</span> : null}
                    </td>
                    <td>
                      <span className={`badge ${contractBadge(c.status)}`}>{c.status}</span>
                    </td>
                    <td className="textRight">
                      <Link href={`/contrato/${c.id}`} className="btn btnPrimary btnSm">
                        <FileText size={13} />
                        Ver / Baixar PDF
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum contrato disponível</h3>
              <p>Quando a gravadora emitir um contrato ou termo de liberação para você, ele aparecerá aqui pronto para download em PDF.</p>
            </div>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
