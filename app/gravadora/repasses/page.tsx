import Link from "next/link";
import { ArrowUpRight, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { registerInternalPayout } from "../../actions/financial";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import {
  formatBRL,
  formatDateBR,
  payoutCategoryLabel,
  roleLabel,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function LabelPayoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  await requirePermission("REPASSES");
  const [params, roster, payouts] = await Promise.all([
    searchParams,
    prisma.user.findMany({
      where: { roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } } },
      include: { profile: true, roles: true },
      orderBy: { balance: "desc" },
    }),
    prisma.payout.findMany({
      orderBy: { paidAt: "desc" },
      take: 40,
      include: { user: true, registeredBy: true },
    }),
  ]);

  const totalPendingBalance = roster.reduce((acc, u) => acc + u.balance, 0);
  const totalPaid = payouts.reduce((acc, p) => acc + p.amount, 0);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Tesouraria Interna"
        title="Repasses Financeiros ao Elenco"
        description="O pagamento é operado 100% internamente pelo escritório. Registre aqui cada Pix ou TED efetuado para baixar o saldo e gerar comprovante no Portal do Titular."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          Repasse registrado com sucesso! O saldo e o histórico do titular já foram atualizados.
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          {params.erro === "saldo"
            ? "O valor informado é maior que o saldo de royalties disponível deste titular."
            : "Preencha titular e valor válido para registrar o repasse."}
        </div>
      ) : null}

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardGold">
          <span className="kpiLabel">Saldo Total a Repassar</span>
          <div className="kpiValue">{formatBRL(totalPendingBalance)}</div>
          <span className="kpiSub">Somatório de saldos disponíveis no elenco</span>
        </article>
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Total Já Repassado</span>
          <div className="kpiValue">{formatBRL(totalPaid)}</div>
          <span className="kpiSub">{payouts.length} transferência(s) registrada(s)</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Titulares no Elenco</span>
          <div className="kpiValue">{roster.length}</div>
          <span className="kpiSub">Com acesso somente-consulta ao extrato</span>
        </article>
      </section>

      <div className="gridMainAside">
        <div>
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Saldos por Titular &amp; Chave Pix</h2>
                <p>Confira a chave cadastrada antes de efetuar o pagamento no banco</p>
              </div>
            </div>
            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Titular</th>
                    <th>Perfil</th>
                    <th>Chave Pix</th>
                    <th className="textRight">Saldo Disponível</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="cellPrimary">{u.name}</span>
                        <span className="cellSub">{u.email}</span>
                      </td>
                      <td>
                        <span className="badge badgeNeutral">
                          {roleLabel(u.roles[0]?.role || "ARTIST")}
                        </span>
                      </td>
                      <td>
                        {u.profile?.pixKey ? (
                          <>
                            <span className="cellPrimary">{u.profile.pixKey}</span>
                            <span className="cellSub">{u.profile.pixType || "PIX"}</span>
                          </>
                        ) : (
                          <span className="cellSub">Cadastrar em Elenco</span>
                        )}
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 700, color: u.balance > 0 ? "var(--gold)" : "var(--text-muted)" }}>
                        {formatBRL(u.balance)}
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
                <h2>Histórico de Repasses Efetuados</h2>
                <p>Comprovantes visíveis no portal de cada artista e compositor</p>
              </div>
            </div>
            <div className="tableWrap">
              {payouts.length ? (
                <table className="dataTable">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Titular</th>
                      <th>Categoria / Ref.</th>
                      <th className="textRight">Valor Pago</th>
                      <th className="textRight">Recibo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="tabular">{formatDateBR(p.paidAt)}</td>
                        <td>
                          <span className="cellPrimary">{p.user.name}</span>
                          {p.pixKeyUsed ? <span className="cellSub">Pix: {p.pixKeyUsed}</span> : null}
                        </td>
                        <td>
                          <span className="badge badgeBrand">{payoutCategoryLabel(p.category)}</span>
                          {p.referenceCode ? (
                            <span className="cellSub">Ref: {p.referenceCode}</span>
                          ) : null}
                        </td>
                        <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                          {formatBRL(p.amount)}
                        </td>
                        <td className="textRight">
                          <Link href={`/recibo/${p.id}`} className="btn btnSecondary btnSm">
                            <FileText size={13} />
                            Recibo
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Nenhum repasse registrado ainda.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Registrar Repasse Interno</h2>
              <p>Lança o pagamento efetuado pelo escritório</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={registerInternalPayout} className="formStack">
              <div className="field">
                <label htmlFor="userId">Titular beneficiado *</label>
                <select id="userId" name="userId" required>
                  <option value="">Selecione artista ou compositor...</option>
                  {roster.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} (Saldo: {formatBRL(u.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="amount">Valor repassado (R$) *</label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="1500.00"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="category">Categoria</label>
                  <select id="category" name="category" defaultValue="ROYALTIES">
                    <option value="ROYALTIES">Royalties (abate saldo)</option>
                    <option value="LIBERACAO">Liberação de Obra</option>
                    <option value="MISTO">Misto (abate saldo)</option>
                  </select>
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="method">Meio de pagamento</label>
                  <select id="method" name="method" defaultValue="PIX">
                    <option value="PIX">Pix</option>
                    <option value="TED">TED / Transferência</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="referenceCode">ID Transação / Comprovante</label>
                  <input id="referenceCode" name="referenceCode" placeholder="Ex: PIX-E2E-..." />
                </div>
              </div>

              <div className="field">
                <label htmlFor="notes">Descrição / Competência</label>
                <textarea
                  id="notes"
                  name="notes"
                  placeholder="Ex: Repasse de royalties referente a Novembro/2026"
                />
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <ArrowUpRight size={15} />
                Confirmar &amp; Registrar Repasse
              </button>
            </form>
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
