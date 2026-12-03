import { CheckCircle2, AlertCircle, FileCheck2 } from "lucide-react";
import { createClearance, updateClearanceStatus } from "../../actions/financial";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  clearanceTypeLabel,
  formatBRL,
  formatDateBR,
  roleLabel,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function ClearancesPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  await requirePermission("LIBERACOES");
  const [params, clearances, roster, releases] = await Promise.all([
    searchParams,
    prisma.clearance.findMany({
      orderBy: { createdAt: "desc" },
      include: { beneficiary: true, release: true },
    }),
    prisma.user.findMany({
      where: { roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } } },
      include: { roles: true },
      orderBy: { name: "asc" },
    }),
    prisma.release.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, artistName: true },
    }),
  ]);

  const totalOpen = clearances
    .filter((c) => ["EM_NEGOCIACAO", "APROVADO", "AGENDADO"].includes(c.status))
    .reduce((acc, c) => acc + c.amount, 0);
  const totalPaid = clearances
    .filter((c) => c.status === "PAGO")
    .reduce((acc, c) => acc + c.amount, 0);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Acordos & Cessões"
        title="Valores de Liberação"
        description="Gerencie valores combinados individualmente com cada artista ou compositor. Ao marcar como Pago, o comprovante entra automaticamente no Portal do Titular."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "criado"
            ? "Valor de liberação registrado e já visível no portal do titular."
            : "Status da liberação atualizado com sucesso!"}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          Verifique os campos obrigatórios (título, titular e valor maior que zero).
        </div>
      ) : null}

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardGold">
          <span className="kpiLabel">Em Aberto / Agendado</span>
          <div className="kpiValue">{formatBRL(totalOpen)}</div>
          <span className="kpiSub">Compromissos de liberação a quitar</span>
        </article>
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Total Já Pago em Liberações</span>
          <div className="kpiValue">{formatBRL(totalPaid)}</div>
          <span className="kpiSub">Quitados pelo escritório</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Total de Acordos</span>
          <div className="kpiValue">{clearances.length}</div>
          <span className="kpiSub">Histórico auditável de liberações</span>
        </article>
      </section>

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Acordos Registrados</h2>
              <p>Atualize o status conforme negociação e pagamento</p>
            </div>
          </div>
          <div className="tableWrap">
            {clearances.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th style={{ minWidth: 190 }}>Obra / Titular</th>
                    <th className="textRight" style={{ whiteSpace: "nowrap" }}>Valor</th>
                    <th>Status</th>
                    <th style={{ minWidth: 210 }}>Atualizar</th>
                  </tr>
                </thead>
                <tbody>
                  {clearances.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="cellPrimary">{c.title}</span>
                        <span className="cellSub">
                          {c.beneficiary.name} • {clearanceTypeLabel(c.type)}
                        </span>
                        <span className="cellSub">
                          {c.dueDate ? `Prev. ${formatDateBR(c.dueDate)}` : "Sem previsão"}
                          {c.paymentRef ? ` • Ref: ${c.paymentRef}` : ""}
                        </span>
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                        {formatBRL(c.amount)}
                      </td>
                      <td>
                        <span className={`badge ${clearanceStatusBadge(c.status)}`}>
                          {clearanceStatusLabel(c.status)}
                        </span>
                      </td>
                      <td>
                        <form
                          action={updateClearanceStatus}
                          style={{ display: "flex", flexDirection: "column", gap: 6 }}
                        >
                          <input type="hidden" name="clearanceId" value={c.id} />
                          <select
                            name="status"
                            defaultValue={c.status}
                            style={{
                              width: "100%",
                              background: "var(--bg-input)",
                              border: "1px solid var(--border-default)",
                              borderRadius: 6,
                              padding: "5px 8px",
                              fontSize: 12,
                            }}
                          >
                            <option value="EM_NEGOCIACAO">Em negociação</option>
                            <option value="APROVADO">Aprovado</option>
                            <option value="AGENDADO">Agendado</option>
                            <option value="PAGO">Pago</option>
                            <option value="CANCELADO">Cancelado</option>
                          </select>
                          <div style={{ display: "flex", gap: 6 }}>
                            <input
                              name="paymentRef"
                              defaultValue={c.paymentRef || ""}
                              placeholder="Ref. Pix"
                              style={{
                                flex: 1,
                                minWidth: 0,
                                background: "var(--bg-input)",
                                border: "1px solid var(--border-default)",
                                borderRadius: 6,
                                padding: "5px 8px",
                                fontSize: 12,
                              }}
                            />
                            <button type="submit" className="btn btnSecondary btnSm">
                              Salvar
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <h3>Nenhuma liberação cadastrada</h3>
                <p>Use o formulário ao lado para cadastrar o primeiro valor de liberação.</p>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Registrar Nova Liberação</h2>
              <p>Valor combinado com artista ou compositor</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={createClearance} className="formStack">
              <div className="field">
                <label htmlFor="title">Descrição / Nome da Obra *</label>
                <input
                  id="title"
                  name="title"
                  placeholder="Ex: Liberação Exclusiva — Sinal Vermelho"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="beneficiaryId">Artista ou Compositor *</label>
                <select id="beneficiaryId" name="beneficiaryId" required>
                  <option value="">Selecione o titular...</option>
                  {roster.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({roleLabel(u.roles[0]?.role || "ARTIST")})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="releaseId">Vincular a lançamento (opcional)</label>
                <select id="releaseId" name="releaseId" defaultValue="">
                  <option value="">Sem vínculo direto</option>
                  {releases.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} — {r.artistName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="type">Tipo</label>
                  <select id="type" name="type" defaultValue="COMPOSICAO">
                    <option value="COMPOSICAO">Liberação de Composição</option>
                    <option value="FONOGRAMA">Liberação de Fonograma</option>
                    <option value="ADIANTAMENTO">Adiantamento / Luvas</option>
                    <option value="PARTICIPACAO">Participação / Feat</option>
                    <option value="EXCLUSIVIDADE">Exclusividade</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="amount">Valor combinado (R$) *</label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="3500.00"
                    required
                  />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="status">Status inicial</label>
                  <select id="status" name="status" defaultValue="APROVADO">
                    <option value="EM_NEGOCIACAO">Em negociação</option>
                    <option value="APROVADO">Aprovado</option>
                    <option value="AGENDADO">Pagamento agendado</option>
                    <option value="PAGO">Já pago</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="dueDate">Previsão de pagamento</label>
                  <input id="dueDate" name="dueDate" type="date" />
                </div>
              </div>

              <div className="field">
                <label htmlFor="paymentRef">Referência / ID Pix (se já pago)</label>
                <input id="paymentRef" name="paymentRef" placeholder="Ex: PIX-E2E-..." />
              </div>

              <div className="field">
                <label htmlFor="notes">Observações (visível ao titular)</label>
                <textarea
                  id="notes"
                  name="notes"
                  placeholder="Ex: Condições de exclusividade ou detalhes do acordo."
                />
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <FileCheck2 size={15} />
                Salvar Valor de Liberação
              </button>
            </form>
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
