import { ShieldCheck } from "lucide-react";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

function formatDateTimeBR(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const ACTION_LABELS: Record<string, string> = {
  CREATE_ROSTER_MEMBER: "Cadastro de Titular/Equipe",
  CREATE_STAFF_ACCOUNT: "Nova Conta de Funcionário",
  UPDATE_STAFF_PERMISSIONS: "Permissões de Funcionário Alteradas",
  DELETE_USER_ACCOUNT: "Conta Excluída pelo Admin Master",
  UPDATE_ROSTER_MEMBER: "Atualização de Titular",
  UPDATE_ROSTER_FULL: "Edição Completa de Ficha",
  UPDATE_OWN_PROFILE: "Edição do Próprio Perfil",
  CHANGE_OWN_PASSWORD: "Alteração de Senha",
  CREATE_CLEARANCE: "Novo Valor de Liberação",
  UPDATE_CLEARANCE_STATUS: "Status de Liberação Alterado",
  RECORD_ROYALTY_STATEMENT: "Lançamento de Royalties",
  IMPORT_ROYALTY_CSV: "Importação CSV de Royalties",
  REGISTER_INTERNAL_PAYOUT: "Repasse Financeiro Registrado",
  UPDATE_LABEL_SETTINGS: "Configurações da Gravadora",
  UPDATE_RELEASE: "Edição de Lançamento",
  ADD_RELEASE_SPLIT: "Split Adicionado",
  REMOVE_RELEASE_SPLIT: "Split Removido",
  DELETE_RELEASE: "Lançamento Excluído",
  TOOLOST_DISPATCH_OK: "Envio p/ Distribuição Concluído",
  TOOLOST_DISPATCH_ERROR: "Falha no Envio p/ Distribuição",
  TOOLOST_OAUTH_CONNECTED: "Canal de Distribuição Conectado",
  TOOLOST_OAUTH_STARTED: "Autorização de Distribuição Iniciada",
};

export default async function AuditLogsPage() {
  await requirePermission("AUDITORIA");
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: true },
  });

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Governança & Compliance"
        title="Auditoria &amp; Logs do Escritório"
        description="Rastreabilidade completa de todas as operações financeiras, edições de catálogo, liberações e acessos realizados na gravadora."
      />

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Últimos 100 Eventos Registrados</h2>
            <p>Histórico imutável para controle da diretoria</p>
          </div>
          <span className="badge badgeBrand">
            <ShieldCheck size={13} />
            Auditoria Ativa
          </span>
        </div>
        <div className="tableWrap">
          {logs.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Data / Hora</th>
                  <th>Responsável</th>
                  <th>Ação</th>
                  <th>Entidade</th>
                  <th>Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="tabular" style={{ whiteSpace: "nowrap" }}>
                      {formatDateTimeBR(log.createdAt)}
                    </td>
                    <td>
                      <span className="cellPrimary">{log.user?.name || "Sistema"}</span>
                      {log.user?.email ? <span className="cellSub">{log.user.email}</span> : null}
                    </td>
                    <td>
                      <span className="badge badgeNeutral">
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>{log.entity}</td>
                    <td
                      style={{
                        color: "var(--text-muted)",
                        fontSize: 12,
                        maxWidth: 320,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {log.metadata ? JSON.stringify(log.metadata) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum evento registrado ainda</h3>
              <p>Todas as ações da equipe e dos titulares aparecerão aqui automaticamente.</p>
            </div>
          )}
        </div>
      </section>
    </LabelShell>
  );
}
