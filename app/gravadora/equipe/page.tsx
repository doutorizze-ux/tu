import { ShieldCheck, UserPlus, CheckCircle2, AlertCircle, Save, Trash2 } from "lucide-react";
import { createStaffAccount, deleteUserAccount, updateStaffPermissions } from "../../actions/team";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requireLabelAdmin } from "../../lib/auth";
import { roleLabel } from "../../lib/format";
import {
  DEFAULT_OPERATOR_PERMISSIONS,
  parsePermissions,
  STAFF_PERMISSIONS,
} from "../../lib/permissions";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function TeamPermissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [admin, params] = await Promise.all([requireLabelAdmin(), searchParams]);

  const staffMembers = await prisma.user.findMany({
    where: {
      roles: { some: { role: { in: ["ADMIN", "OPERATOR"] } } },
    },
    include: { roles: true, profile: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Admin Master • Controle de Acesso"
        title="Equipe Interna &amp; Permissões"
        description="Crie contas para funcionários da Tunix Records e defina exatamente quais módulos cada pessoa pode acessar. Somente o Admin Master visualiza esta tela."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "criado"
            ? "Conta de funcionário criada com sucesso e permissões aplicadas!"
            : "Permissões e status da conta atualizados com sucesso!"}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          {params.erro === "email"
            ? "Já existe uma conta cadastrada com este e-mail."
            : "Preencha nome, e-mail e uma senha inicial com pelo menos 6 caracteres."}
        </div>
      ) : null}

      <div className="gridMainAside">
        <div>
          {staffMembers.map((member) => {
            const isMaster = member.roles.some((r) => r.role === "ADMIN");
            const isSelf = member.id === admin.id;
            const currentPerms = new Set(parsePermissions(member.permissions));

            return (
              <section className="panel" key={member.id}>
                <div className="panelHeader">
                  <div>
                    <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span>{member.name}</span>
                      <span className={`badge ${isMaster ? "badgeGold" : "badgeBrand"}`}>
                        {roleLabel(isMaster ? "ADMIN" : "OPERATOR")}
                      </span>
                      {!member.isActive ? (
                        <span className="badge badgeDanger">Bloqueado</span>
                      ) : null}
                    </h2>
                    <p>
                      {member.email}
                      {member.profile?.fullName ? ` • ${member.profile.fullName}` : ""}
                    </p>
                  </div>
                  {isSelf ? (
                    <span className="badge badgeSuccess">
                      <ShieldCheck size={12} />
                      Sua Conta Master
                    </span>
                  ) : null}
                </div>

                <div className="panelBody">
                  <form action={updateStaffPermissions} className="formStack">
                    <input type="hidden" name="userId" value={member.id} />

                    {!isSelf ? (
                      <div className="formGrid3">
                        <div className="field">
                          <label>Nível da Conta</label>
                          <select
                            name="accessLevel"
                            defaultValue={isMaster ? "ADMIN" : "OPERATOR"}
                          >
                            <option value="OPERATOR">Funcionário Tunix (Permissões abaixo)</option>
                            <option value="ADMIN">Admin Master (Acesso Total)</option>
                          </select>
                        </div>

                        <div className="field">
                          <label>Nova senha (opcional)</label>
                          <input
                            name="newPassword"
                            type="password"
                            minLength={6}
                            placeholder="Deixe vazio p/ manter"
                          />
                        </div>

                        <div className="field" style={{ justifyContent: "center" }}>
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8,
                              cursor: "pointer",
                              marginTop: 18,
                            }}
                          >
                            <input
                              type="checkbox"
                              name="isActive"
                              defaultChecked={member.isActive}
                            />
                            <span>Acesso ativo</span>
                          </label>
                        </div>
                      </div>
                    ) : (
                      <input type="hidden" name="accessLevel" value="ADMIN" />
                    )}

                    {isMaster ? (
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 8,
                          background: "var(--gold-soft)",
                          border: "1px solid var(--gold-border)",
                          color: "#e5be6d",
                          fontSize: 13,
                        }}
                      >
                        <strong>Acesso irrestrito:</strong> contas <em>Admin Master</em> possuem
                        permissão total em todos os módulos da gravadora, incluindo gestão de equipe e financeiro.
                      </div>
                    ) : (
                      <div>
                        <span
                          style={{
                            display: "block",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--text-secondary)",
                            marginBottom: 10,
                          }}
                        >
                          Módulos liberados para este funcionário:
                        </span>
                        <div className="formGrid">
                          {STAFF_PERMISSIONS.map((perm) => (
                            <label
                              key={perm.code}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 10,
                                padding: 11,
                                borderRadius: 8,
                                background: "var(--bg-input)",
                                border: "1px solid var(--border-subtle)",
                                cursor: "pointer",
                              }}
                            >
                              <input
                                type="checkbox"
                                name="permissions"
                                value={perm.code}
                                defaultChecked={currentPerms.has(perm.code)}
                                style={{ marginTop: 3 }}
                              />
                              <span>
                                <strong style={{ display: "block", fontSize: 13 }}>
                                  {perm.label}
                                </strong>
                                <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                                  {perm.description}
                                </span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {!isSelf ? (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <button type="submit" className="btn btnSecondary">
                          <Save size={14} />
                          Salvar Permissões
                        </button>
                      </div>
                    ) : null}
                  </form>

                  {!isSelf ? (
                    <form
                      action={deleteUserAccount}
                      style={{
                        marginTop: 14,
                        paddingTop: 14,
                        borderTop: "1px solid var(--border-subtle)",
                        display: "flex",
                        justifyContent: "flex-end",
                      }}
                    >
                      <input type="hidden" name="userId" value={member.id} />
                      <input type="hidden" name="returnTo" value="/gravadora/equipe" />
                      <button type="submit" className="btn btnDanger btnSm">
                        <Trash2 size={13} />
                        Excluir Conta
                      </button>
                    </form>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Criar Conta de Funcionário</h2>
              <p>Defina cargo e permissões exatas</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={createStaffAccount} className="formStack">
              <div className="field">
                <label htmlFor="name">Nome do funcionário *</label>
                <input id="name" name="name" placeholder="Ex: Carla Souza" required />
              </div>

              <div className="field">
                <label htmlFor="jobTitle">Cargo / Departamento</label>
                <input id="jobTitle" name="jobTitle" placeholder="Ex: A&R, Financeiro, Catálogo..." />
              </div>

              <div className="field">
                <label htmlFor="email">E-mail corporativo *</label>
                <input id="email" name="email" type="email" placeholder="carla@tunix.com.br" required />
              </div>

              <div className="field">
                <label htmlFor="password">Senha inicial *</label>
                <input id="password" name="password" type="text" minLength={6} placeholder="Mínimo 6 caracteres" required />
              </div>

              <div className="field">
                <label htmlFor="accessLevel">Nível de acesso</label>
                <select id="accessLevel" name="accessLevel" defaultValue="OPERATOR">
                  <option value="OPERATOR">Funcionário Tunix (usar permissões marcadas)</option>
                  <option value="ADMIN">Admin Master (acesso total irrestrito)</option>
                </select>
              </div>

              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: 8,
                  }}
                >
                  Permissões do funcionário:
                </span>
                <div className="formStack" style={{ gap: 8 }}>
                  {STAFF_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.code}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 9,
                        padding: 10,
                        borderRadius: 8,
                        background: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        name="permissions"
                        value={perm.code}
                        defaultChecked={DEFAULT_OPERATOR_PERMISSIONS.includes(perm.code)}
                        style={{ marginTop: 2 }}
                      />
                      <span>
                        <strong style={{ display: "block", fontSize: 12.5 }}>{perm.label}</strong>
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                          {perm.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <UserPlus size={15} />
                Criar Conta com Permissões
              </button>
            </form>
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
