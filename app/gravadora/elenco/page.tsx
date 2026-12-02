import { UserPlus, CheckCircle2, AlertCircle } from "lucide-react";
import { createRosterMember, updateRosterPix } from "../../actions/roster";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { formatBRL, roleLabel } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function RosterPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  const [params, users] = await Promise.all([
    searchParams,
    prisma.user.findMany({
      include: {
        roles: true,
        profile: true,
        _count: {
          select: { contributions: true, clearances: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const roster = users.filter((u) =>
    u.roles.some((r) => ["ARTIST", "COMPOSER"].includes(r.role))
  );
  const staff = users.filter((u) =>
    u.roles.some((r) => ["ADMIN", "OPERATOR"].includes(r.role))
  );

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Gestão de Pessoas"
        title="Elenco, Compositores & Equipe"
        description="Cadastre artistas e compositores para liberar acesso exclusivo ao Portal de Royalties e Liberações. Sem cadastro público."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "criado"
            ? "Cadastro criado com sucesso! O acesso já está ativo para login."
            : "Dados do titular atualizados com sucesso."}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          {params.erro === "email"
            ? "Já existe um usuário cadastrado com este e-mail."
            : "Preencha nome, e-mail e uma senha inicial com pelo menos 6 caracteres."}
        </div>
      ) : null}

      <div className="gridMainAside">
        <div>
          <section className="panel">
            <div className="panelHeader">
              <div>
                <h2>Artistas &amp; Compositores ({roster.length})</h2>
                <p>Titulares com acesso restrito ao Portal Financeiro</p>
              </div>
            </div>
            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Titular</th>
                    <th>Perfil</th>
                    <th>Chave Pix</th>
                    <th className="textRight">Saldo Royalties</th>
                    <th>Atualizar Pix / Senha</th>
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
                        <span className="badge badgeBrand">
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
                          <span className="cellSub">Não informada</span>
                        )}
                      </td>
                      <td className="textRight tabular" style={{ fontWeight: 700 }}>
                        {formatBRL(u.balance)}
                      </td>
                      <td>
                        <form
                          action={updateRosterPix}
                          style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}
                        >
                          <input type="hidden" name="userId" value={u.id} />
                          <input
                            type="hidden"
                            name="pixType"
                            value={u.profile?.pixType || "CPF"}
                          />
                          <input
                            name="pixKey"
                            defaultValue={u.profile?.pixKey || ""}
                            placeholder="Chave Pix"
                            style={{
                              width: 135,
                              background: "var(--bg-input)",
                              border: "1px solid var(--border-default)",
                              borderRadius: 6,
                              padding: "5px 8px",
                              fontSize: 12,
                            }}
                          />
                          <input
                            name="newPassword"
                            type="password"
                            placeholder="Nova senha (opc.)"
                            style={{
                              width: 125,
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
                        </form>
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
                <h2>Equipe Interna do Escritório ({staff.length})</h2>
                <p>Usuários com permissão para operar catálogo, TooLost e financeiro</p>
              </div>
            </div>
            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Nível</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="cellPrimary">{u.name}</span>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                      <td>
                        <span className="badge badgeGold">
                          {roleLabel(u.roles[0]?.role || "OPERATOR")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Novo Cadastro</h2>
              <p>Emitir acesso privado para artista, compositor ou equipe</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={createRosterMember} className="formStack">
              <div className="field">
                <label htmlFor="role">Tipo de acesso *</label>
                <select id="role" name="role" defaultValue="ARTIST">
                  <option value="ARTIST">Artista (Portal Restrito)</option>
                  <option value="COMPOSER">Compositor (Portal Restrito)</option>
                  <option value="OPERATOR">Funcionário / Operação (Escritório)</option>
                  <option value="ADMIN">Diretoria / Admin (Escritório)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="name">Nome artístico ou nome *</label>
                <input id="name" name="name" placeholder="Ex: Lucas Vianna" required />
              </div>

              <div className="field">
                <label htmlFor="fullName">Nome civil / Razão Social</label>
                <input id="fullName" name="fullName" placeholder="Nome completo para contrato" />
              </div>

              <div className="field">
                <label htmlFor="email">E-mail de login *</label>
                <input id="email" name="email" type="email" placeholder="artista@email.com" required />
              </div>

              <div className="field">
                <label htmlFor="password">Senha inicial de acesso *</label>
                <input
                  id="password"
                  name="password"
                  type="text"
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  required
                />
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="cpf">CPF / CNPJ</label>
                  <input id="cpf" name="cpf" placeholder="000.000.000-00" />
                </div>
                <div className="field">
                  <label htmlFor="phone">WhatsApp</label>
                  <input id="phone" name="phone" placeholder="(11) 99999-9999" />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="pixType">Tipo Chave Pix</label>
                  <select id="pixType" name="pixType" defaultValue="CPF">
                    <option value="CPF">CPF</option>
                    <option value="CNPJ">CNPJ</option>
                    <option value="EMAIL">E-mail</option>
                    <option value="CELULAR">Celular</option>
                    <option value="ALEATORIA">Chave Aleatória</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="pixKey">Chave Pix p/ repasses</label>
                  <input id="pixKey" name="pixKey" placeholder="Chave Pix do titular" />
                </div>
              </div>

              <div className="field">
                <label htmlFor="contractNotes">Observações contratuais (interno)</label>
                <textarea
                  id="contractNotes"
                  name="contractNotes"
                  placeholder="Ex: Split padrão 50/50, exclusividade 12 meses..."
                />
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <UserPlus size={15} />
                Criar Acesso
              </button>
            </form>
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
