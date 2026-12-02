import { Save, KeyRound, CheckCircle2, AlertCircle } from "lucide-react";
import { changeOwnPassword, updateOwnProfile } from "../actions/profile";
import type { AuthUser } from "../lib/auth";
import { roleLabel } from "../lib/format";

export function ProfileEditor({
  user,
  showBankFields,
  sucesso,
  erro,
}: {
  user: AuthUser;
  showBankFields: boolean;
  sucesso?: string;
  erro?: string;
}) {
  const primaryRole = user.roles[0]?.role ?? "ARTIST";

  return (
    <>
      {sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {sucesso === "senha"
            ? "Sua senha de acesso foi alterada com sucesso."
            : "Dados do seu perfil atualizados com sucesso!"}
        </div>
      ) : null}

      {erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          {erro === "senha_atual"
            ? "A senha atual informada está incorreta."
            : erro === "senha_diferente"
              ? "A confirmação da nova senha não confere."
              : erro === "senha_curta"
                ? "A nova senha precisa ter no mínimo 6 caracteres."
                : "Preencha corretamente os campos obrigatórios."}
        </div>
      ) : null}

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Dados Pessoais &amp; {showBankFields ? "Recebimento Pix" : "Identificação"}</h2>
              <p>
                Conta: <strong>{user.email}</strong> • Perfil:{" "}
                <span className="badge badgeBrand">{roleLabel(primaryRole)}</span>
              </p>
            </div>
          </div>
          <div className="panelBody">
            <form action={updateOwnProfile} className="formStack">
              <div className="formGrid">
                <div className="field">
                  <label htmlFor="name">Nome de exibição / Artístico *</label>
                  <input id="name" name="name" defaultValue={user.name} required />
                </div>
                <div className="field">
                  <label htmlFor="fullName">Nome completo / Razão Social</label>
                  <input
                    id="fullName"
                    name="fullName"
                    defaultValue={user.profile?.fullName || ""}
                  />
                </div>
              </div>

              <div className="formGrid3">
                <div className="field">
                  <label htmlFor="cpf">CPF / CNPJ</label>
                  <input
                    id="cpf"
                    name="cpf"
                    defaultValue={user.profile?.cpf || ""}
                    placeholder="000.000.000-00"
                  />
                </div>
                <div className="field">
                  <label htmlFor="phone">Telefone / WhatsApp</label>
                  <input
                    id="phone"
                    name="phone"
                    defaultValue={user.profile?.phone || ""}
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div className="field">
                  <label htmlFor="city">Cidade / UF</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      id="city"
                      name="city"
                      defaultValue={user.profile?.city || ""}
                      placeholder="Cidade"
                      style={{ flex: 2 }}
                    />
                    <input
                      name="state"
                      defaultValue={user.profile?.state || ""}
                      placeholder="UF"
                      maxLength={2}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
              </div>

              {showBankFields ? (
                <>
                  <div
                    style={{
                      borderTop: "1px solid var(--border-subtle)",
                      paddingTop: 16,
                      marginTop: 4,
                    }}
                  >
                    <strong style={{ display: "block", fontSize: 13.5, marginBottom: 4 }}>
                      Dados Bancários / Pix para Repasses da Gravadora
                    </strong>
                    <span className="fieldHint">
                      Estes dados são usados pelo financeiro da Tunix Records para transferir seus royalties e valores de liberação.
                    </span>
                  </div>

                  <div className="formGrid">
                    <div className="field">
                      <label htmlFor="pixType">Tipo de Chave Pix</label>
                      <select
                        id="pixType"
                        name="pixType"
                        defaultValue={user.profile?.pixType || "CPF"}
                      >
                        <option value="CPF">CPF</option>
                        <option value="CNPJ">CNPJ</option>
                        <option value="EMAIL">E-mail</option>
                        <option value="CELULAR">Celular</option>
                        <option value="ALEATORIA">Chave Aleatória</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="pixKey">Chave Pix</label>
                      <input
                        id="pixKey"
                        name="pixKey"
                        defaultValue={user.profile?.pixKey || ""}
                        placeholder="Sua chave Pix"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="bankInfo">Dados bancários complementares (opcional)</label>
                    <input
                      id="bankInfo"
                      name="bankInfo"
                      defaultValue={user.profile?.bankInfo || ""}
                      placeholder="Banco, Agência e Conta"
                    />
                  </div>
                </>
              ) : null}

              <div>
                <button type="submit" className="btn btnPrimary">
                  <Save size={15} />
                  Salvar Alterações do Perfil
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Segurança &amp; Senha</h2>
              <p>Atualize sua senha de acesso à plataforma</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={changeOwnPassword} className="formStack">
              <div className="field">
                <label htmlFor="currentPassword">Senha atual *</label>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </div>

              <div className="field">
                <label htmlFor="newPassword">Nova senha *</label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  required
                  autoComplete="new-password"
                />
              </div>

              <div className="field">
                <label htmlFor="confirmPassword">Confirmar nova senha *</label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  minLength={6}
                  required
                  autoComplete="new-password"
                />
              </div>

              <button type="submit" className="btn btnSecondary btnBlock">
                <KeyRound size={15} />
                Alterar Senha
              </button>
            </form>
          </div>
        </section>
      </div>
    </>
  );
}
