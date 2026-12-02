import { CheckCircle2, AlertCircle, Link2, RefreshCw, Save, KeyRound } from "lucide-react";
import {
  saveLabelSettings,
  saveManualDistributionToken,
  startTooLostConnect,
  testTooLostConnection,
} from "../../actions/settings";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import { formatDateBR } from "../../lib/format";
import { prisma } from "../../lib/prisma";
import { isTooLostOAuthConfigured } from "../../lib/toolost";

export const dynamic = "force-dynamic";

export default async function LabelSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  await requirePermission("CONFIGURACOES");
  const [params, settings, integration] = await Promise.all([
    searchParams,
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
    prisma.distributionIntegration.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const hasOAuthEnv = isTooLostOAuthConfigured();

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Infraestrutura da Gravadora"
        title="Configurações &amp; Distribuição Global"
        description="Defina os dados oficiais do seu CNPJ uma única vez para preencher automaticamente todos os lançamentos e gerencie a rede de distribuição."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "teste_ok"
            ? "Conexão com a rede de distribuição validada com sucesso!"
            : "Configurações padrão da gravadora salvas com sucesso!"}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          {params.erro === "toolost_env"
            ? "Credenciais de distribuição não configuradas nas variáveis de ambiente do servidor."
            : "Não foi possível validar a conexão com a rede de distribuição. Reautorize a conta."}
        </div>
      ) : null}

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Dados Padrão da Gravadora (CNPJ &amp; Selo)</h2>
              <p>Preenchidos automaticamente nos bastidores em todo novo lançamento</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={saveLabelSettings} className="formStack">
              <div className="formGrid">
                <div className="field">
                  <label htmlFor="labelName">Nome do Selo / Gravadora *</label>
                  <input
                    id="labelName"
                    name="labelName"
                    defaultValue={settings?.labelName || "Tunix Records"}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="cnpj">CNPJ da Gravadora</label>
                  <input
                    id="cnpj"
                    name="cnpj"
                    defaultValue={settings?.cnpj || ""}
                    placeholder="00.000.000/0001-00"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="legalName">Razão Social (Titular dos Direitos)</label>
                <input
                  id="legalName"
                  name="legalName"
                  defaultValue={settings?.legalName || "Tunix Gravadora e Entretenimento LTDA"}
                />
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="defaultPLine">Linha P padrão (Fonograma)</label>
                  <input
                    id="defaultPLine"
                    name="defaultPLine"
                    defaultValue={settings?.defaultPLine || "2026 Tunix Records"}
                  />
                </div>
                <div className="field">
                  <label htmlFor="defaultCLine">Linha C padrão (Copyright)</label>
                  <input
                    id="defaultCLine"
                    name="defaultCLine"
                    defaultValue={settings?.defaultCLine || "2026 Tunix Records"}
                  />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="defaultLanguage">Idioma padrão</label>
                  <select
                    id="defaultLanguage"
                    name="defaultLanguage"
                    defaultValue={settings?.defaultLanguage || "pt-BR"}
                  >
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en">Inglês</option>
                    <option value="es">Espanhol</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="defaultTerritories">Territórios padrão</label>
                  <input
                    id="defaultTerritories"
                    name="defaultTerritories"
                    defaultValue={settings?.defaultTerritories || "WORLDWIDE"}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", padding: "6px 0" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    name="autoAssignIsrc"
                    defaultChecked={settings?.autoAssignIsrc ?? true}
                  />
                  <span>Gerar ISRC automaticamente na distribuição</span>
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    name="autoAssignUpc"
                    defaultChecked={settings?.autoAssignUpc ?? true}
                  />
                  <span>Gerar UPC automaticamente na distribuição</span>
                </label>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="contactEmail">E-mail do escritório</label>
                  <input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    defaultValue={settings?.contactEmail || ""}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contactPhone">Telefone / WhatsApp</label>
                  <input
                    id="contactPhone"
                    name="contactPhone"
                    defaultValue={settings?.contactPhone || ""}
                  />
                </div>
              </div>

              <div>
                <button type="submit" className="btn btnPrimary">
                  <Save size={15} />
                  Salvar Configurações da Gravadora
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Rede de Distribuição Global</h2>
              <p>Gateway oficial de entrega às plataformas digitais</p>
            </div>
            <span
              className={`badge ${
                integration?.status === "ACTIVE"
                  ? "badgeSuccess"
                  : integration
                    ? "badgeDanger"
                    : "badgeWarning"
              }`}
            >
              {integration?.status === "ACTIVE"
                ? "Conectada"
                : integration
                  ? "Reautorização Necessária"
                  : "Desconectada"}
            </span>
          </div>
          <div className="panelBody formStack">
            {integration ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <span className="cellSub">Status da última verificação</span>
                <span className="cellPrimary" style={{ marginTop: 4 }}>
                  {integration.lastTestMessage || "Canal de distribuição autenticado"}
                </span>
                <span className="cellSub" style={{ marginTop: 6 }}>
                  Gateway: Tunix Global Delivery Network
                </span>
                <span className="cellSub">
                  Último teste: {formatDateBR(integration.lastTestedAt)}
                </span>
              </div>
            ) : (
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13.5 }}>
                Autorize o canal oficial da gravadora para enviar lançamentos diretamente às plataformas digitais em 1 clique.
              </p>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <form action={startTooLostConnect}>
                <button type="submit" className="btn btnPrimary btnBlock" disabled={!hasOAuthEnv}>
                  <Link2 size={15} />
                  {integration ? "Reautorizar Canal de Distribuição" : "Conectar Canal de Distribuição"}
                </button>
              </form>

              {integration ? (
                <form action={testTooLostConnection}>
                  <button type="submit" className="btn btnSecondary btnBlock">
                    <RefreshCw size={15} />
                    Testar Conexão Agora
                  </button>
                </form>
              ) : null}

              {!hasOAuthEnv ? (
                <span className="fieldHint">
                  Configure as credenciais de distribuição nas variáveis de ambiente do servidor para habilitar a conexão.
                </span>
              ) : null}
            </div>

            <details
              style={{
                marginTop: 10,
                paddingTop: 14,
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <summary
                style={{
                  cursor: "pointer",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                }}
              >
                Conexão direta por Bearer Token (Avançado)
              </summary>
              <form action={saveManualDistributionToken} className="formStack" style={{ marginTop: 12 }}>
                <div className="field">
                  <label htmlFor="accessToken">Access Token oficial *</label>
                  <input
                    id="accessToken"
                    name="accessToken"
                    type="password"
                    placeholder="Cole aqui o Bearer Token gerado no portal de API"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="refreshToken">Refresh Token (opcional)</label>
                  <input
                    id="refreshToken"
                    name="refreshToken"
                    type="password"
                    placeholder="Opcional — para renovação futura"
                  />
                </div>
                <button type="submit" className="btn btnSecondary btnBlock">
                  <KeyRound size={14} />
                  Validar e Salvar Token
                </button>
              </form>
            </details>
          </div>
        </section>
      </div>
    </LabelShell>
  );
}
