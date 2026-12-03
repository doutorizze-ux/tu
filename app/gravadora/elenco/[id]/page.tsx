import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Save, CheckCircle2, AlertCircle, FileText, Trash2 } from "lucide-react";
import { updateFullRosterMember } from "../../../actions/roster";
import { deleteUserAccount } from "../../../actions/team";
import { LabelShell, PageHeader } from "../../../components/app-shell";
import { isLabelAdmin, requireLabelStaff } from "../../../lib/auth";
import {
  clearanceStatusBadge,
  clearanceStatusLabel,
  formatBRL,
  formatDateBR,
  payoutCategoryLabel,
  roleLabel,
} from "../../../lib/format";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function RosterMemberDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [currentUser, { id }, query] = await Promise.all([
    requireLabelStaff(),
    params,
    searchParams,
  ]);
  const canDelete = isLabelAdmin(currentUser) && currentUser.id !== id;

  const member = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      roles: true,
      contributions: { include: { release: true } },
      clearances: { orderBy: { createdAt: "desc" } },
      payoutsReceived: { orderBy: { paidAt: "desc" }, take: 15 },
    },
  });

  if (!member) {
    notFound();
  }

  const currentRole = member.roles[0]?.role || "ARTIST";
  const totalPaid = member.payoutsReceived.reduce((acc, p) => acc + p.amount, 0);

  return (
    <LabelShell>
      <PageHeader
        eyebrow={`Ficha Completa • ${roleLabel(currentRole)}`}
        title={member.name}
        description={`${member.email} • ${member.isActive ? "Acesso ativo" : "Acesso bloqueado"}`}
        actions={
          <>
            <Link href={`/portal/extrato?userId=${member.id}`} className="btn btnPrimary">
              <FileText size={15} />
              Extrato PDF do Titular
            </Link>
            <Link href="/gravadora/elenco" className="btn btnSecondary">
              <ArrowLeft size={15} />
              Voltar ao Elenco
            </Link>
          </>
        }
      />

      {query.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          Ficha do titular atualizada com sucesso!
        </div>
      ) : null}

      {query.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          Verifique nome e e-mail obrigatórios antes de salvar.
        </div>
      ) : null}

      <section className="kpiGrid kpiGrid3">
        <article className="kpiCard kpiCardAccent">
          <span className="kpiLabel">Saldo de Royalties</span>
          <div className="kpiValue">{formatBRL(member.balance)}</div>
          <span className="kpiSub">Disponível para repasse interno</span>
        </article>
        <article className="kpiCard kpiCardGold">
          <span className="kpiLabel">Participações no Catálogo</span>
          <div className="kpiValue">{member.contributions.length}</div>
          <span className="kpiSub">Obras vinculadas ao portal</span>
        </article>
        <article className="kpiCard">
          <span className="kpiLabel">Total Já Repassado</span>
          <div className="kpiValue">{formatBRL(totalPaid)}</div>
          <span className="kpiSub">{member.payoutsReceived.length} transferência(s)</span>
        </article>
      </section>

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Editar Ficha, Contrato &amp; Acesso</h2>
              <p>Controle completo de dados cadastrais, Pix, nível de acesso e senha</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={updateFullRosterMember} className="formStack">
              <input type="hidden" name="userId" value={member.id} />

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="name">Nome artístico / exibição *</label>
                  <input id="name" name="name" defaultValue={member.name} required />
                </div>
                <div className="field">
                  <label htmlFor="fullName">Nome completo / Razão Social</label>
                  <input id="fullName" name="fullName" defaultValue={member.profile?.fullName || ""} />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="email">E-mail de login *</label>
                  <input id="email" name="email" type="email" defaultValue={member.email} required />
                </div>
                <div className="field">
                  <label htmlFor="role">Perfil de acesso</label>
                  <select id="role" name="role" defaultValue={currentRole}>
                    <option value="ARTIST">Artista (Portal Restrito)</option>
                    <option value="COMPOSER">Compositor (Portal Restrito)</option>
                    <option value="OPERATOR">Operação / A&amp;R (Escritório)</option>
                    <option value="ADMIN">Diretoria / Admin (Escritório)</option>
                  </select>
                </div>
              </div>

              <div className="formGrid3">
                <div className="field">
                  <label htmlFor="cpf">CPF / CNPJ</label>
                  <input id="cpf" name="cpf" defaultValue={member.profile?.cpf || ""} />
                </div>
                <div className="field">
                  <label htmlFor="phone">WhatsApp</label>
                  <input id="phone" name="phone" defaultValue={member.profile?.phone || ""} />
                </div>
                <div className="field">
                  <label htmlFor="city">Cidade / UF</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input id="city" name="city" defaultValue={member.profile?.city || ""} style={{ flex: 2 }} />
                    <input name="state" defaultValue={member.profile?.state || ""} maxLength={2} style={{ flex: 1 }} />
                  </div>
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="pixType">Tipo de Chave Pix</label>
                  <select id="pixType" name="pixType" defaultValue={member.profile?.pixType || "CPF"}>
                    <option value="CPF">CPF</option>
                    <option value="CNPJ">CNPJ</option>
                    <option value="EMAIL">E-mail</option>
                    <option value="CELULAR">Celular</option>
                    <option value="ALEATORIA">Chave Aleatória</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="pixKey">Chave Pix</label>
                  <input id="pixKey" name="pixKey" defaultValue={member.profile?.pixKey || ""} />
                </div>
              </div>

              <div className="field">
                <label htmlFor="bankInfo">Dados bancários complementares</label>
                <input id="bankInfo" name="bankInfo" defaultValue={member.profile?.bankInfo || ""} placeholder="Banco, agência e conta" />
              </div>

              <div className="field">
                <label htmlFor="contractNotes">Notas contratuais (exclusivo da gravadora)</label>
                <textarea id="contractNotes" name="contractNotes" defaultValue={member.profile?.contractNotes || ""} />
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="newPassword">Redefinir senha (opcional)</label>
                  <input id="newPassword" name="newPassword" type="password" minLength={6} placeholder="Deixe vazio para manter" />
                </div>
                <div className="field" style={{ justifyContent: "center" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", marginTop: 18 }}>
                    <input type="checkbox" name="isActive" defaultChecked={member.isActive} />
                    <span>Conta ativa (desmarque para bloquear acesso)</span>
                  </label>
                </div>
              </div>

              <div>
                <button type="submit" className="btn btnPrimary">
                  <Save size={15} />
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </section>

        <div>
          <section className="panel">
            <div className="panelHeader">
              <h2>Obras com Participação</h2>
            </div>
            <div className="tableWrap">
              {member.contributions.length ? (
                <table className="dataTable">
                  <tbody>
                    {member.contributions.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <Link href={`/gravadora/lancamentos/${c.releaseId}`} className="cellPrimary">
                            {c.release.title}
                          </Link>
                          <span className="cellSub">{roleLabel(c.role)}</span>
                        </td>
                        <td className="textRight tabular" style={{ fontWeight: 700 }}>
                          {c.royaltyShare ?? 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Nenhuma obra vinculada ainda.</p>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2>Liberações ({member.clearances.length})</h2>
            </div>
            <div className="tableWrap">
              {member.clearances.length ? (
                <table className="dataTable">
                  <tbody>
                    {member.clearances.map((cl) => (
                      <tr key={cl.id}>
                        <td>
                          <span className="cellPrimary">{cl.title}</span>
                          <span className={`badge ${clearanceStatusBadge(cl.status)}`} style={{ marginTop: 4 }}>
                            {clearanceStatusLabel(cl.status)}
                          </span>
                        </td>
                        <td className="textRight tabular" style={{ fontWeight: 700 }}>
                          {formatBRL(cl.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Sem valores de liberação registrados.</p>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <h2>Últimos Repasses</h2>
            </div>
            <div className="tableWrap">
              {member.payoutsReceived.length ? (
                <table className="dataTable">
                  <tbody>
                    {member.payoutsReceived.slice(0, 6).map((p) => (
                      <tr key={p.id}>
                        <td>
                          <span className="cellPrimary">{payoutCategoryLabel(p.category)}</span>
                          <span className="cellSub">{formatDateBR(p.paidAt)}</span>
                        </td>
                        <td className="textRight tabular" style={{ fontWeight: 700, color: "var(--success)" }}>
                          {formatBRL(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="emptyState">
                  <p>Nenhum repasse realizado ainda.</p>
                </div>
              )}
            </div>
          </section>

          {canDelete ? (
            <section className="panel">
              <div className="panelHeader">
                <h2>Zona do Admin Master</h2>
              </div>
              <div className="panelBody formStack">
                <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>
                  Remove esta conta permanentemente. Músicas do catálogo permanecem intactas na gravadora.
                </p>
                <form action={deleteUserAccount}>
                  <input type="hidden" name="userId" value={member.id} />
                  <input type="hidden" name="returnTo" value="/gravadora/elenco" />
                  <button type="submit" className="btn btnDanger btnBlock">
                    <Trash2 size={14} />
                    Excluir Conta Permanentemente
                  </button>
                </form>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </LabelShell>
  );
}
