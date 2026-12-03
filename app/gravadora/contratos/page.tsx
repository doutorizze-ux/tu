import Link from "next/link";
import {
  FileText,
  Plus,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ScrollText,
} from "lucide-react";
import {
  createContractTemplate,
  deleteContract,
  deleteContractTemplate,
  generateContract,
  updateContractStatus,
} from "../../actions/contracts";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { isLabelAdmin, requirePermission } from "../../lib/auth";
import {
  CONTRACT_VARIABLES_HELP,
  ensureDefaultContractTemplates,
} from "../../lib/contract-templates";
import { formatBRL, formatDateBR, roleLabel } from "../../lib/format";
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

export default async function LabelContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [user, params] = await Promise.all([
    requirePermission("CONTRATOS"),
    searchParams,
  ]);
  await ensureDefaultContractTemplates();

  const isAdmin = isLabelAdmin(user);

  const [templates, contracts, roster] = await Promise.all([
    prisma.contractTemplate.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.contract.findMany({
      orderBy: { createdAt: "desc" },
      include: { partyUser: true },
    }),
    prisma.user.findMany({
      where: { roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } } },
      include: { roles: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Jurídico & Timbrados"
        title="Contratos da Gravadora"
        description="Gere contratos jurídicos timbrados com preenchimento automático de CNPJ, CPF, Pix e cláusulas usando modelos padrão ou redigindo um contrato do zero."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "modelo"
            ? "Novo modelo de contrato salvo e disponível para uso!"
            : params.sucesso === "excluido" || params.sucesso === "modelo_excluido"
              ? "Registro removido com sucesso."
              : "Status do contrato atualizado com sucesso!"}
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          Preencha os campos obrigatórios (titular e modelo ou texto do contrato).
        </div>
      ) : null}

      <div className="grid2">
        {/* GERAR CONTRATO TIMBRADO */}
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Emitir Contrato Timbrado</h2>
              <p>Preenche automaticamente CNPJ da Tunix + CPF/Nome/Pix do artista</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={generateContract} className="formStack">
              <div className="formGrid">
                <div className="field">
                  <label htmlFor="partyUserId">Artista ou Compositor *</label>
                  <select id="partyUserId" name="partyUserId" required>
                    <option value="">Selecione o titular...</option>
                    {roster.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({roleLabel(u.roles[0]?.role || "ARTIST")})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="mode">Modo de criação</label>
                  <select id="mode" name="mode" defaultValue="template">
                    <option value="template">Usar Modelo Padrão (Automático)</option>
                    <option value="custom">Escrever Contrato do Zero (Livre)</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="templateId">Modelo Jurídico Padrão</label>
                <select id="templateId" name="templateId" defaultValue={templates[0]?.id || ""}>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="title">Título do documento (opcional)</label>
                  <input id="title" name="title" placeholder="Usa nome do modelo se vazio" />
                </div>
                <div className="field">
                  <label htmlFor="workTitle">Obra / Projeto Musical</label>
                  <input id="workTitle" name="workTitle" placeholder="Ex: Álbum Ao Vivo 2027" />
                </div>
              </div>

              <div className="formGrid3">
                <div className="field">
                  <label htmlFor="amount">Valor / Luvas (R$)</label>
                  <input id="amount" name="amount" type="number" step="0.01" placeholder="Opcional" />
                </div>
                <div className="field">
                  <label htmlFor="artistShare">% Titular</label>
                  <input id="artistShare" name="artistShare" type="number" step="0.5" defaultValue="50" />
                </div>
                <div className="field">
                  <label htmlFor="labelShare">% Gravadora</label>
                  <input id="labelShare" name="labelShare" type="number" step="0.5" defaultValue="50" />
                </div>
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="termMonths">Prazo (meses)</label>
                  <input id="termMonths" name="termMonths" type="number" defaultValue="24" min="1" />
                </div>
                <div className="field">
                  <label htmlFor="status">Status inicial</label>
                  <select id="status" name="status" defaultValue="ENVIADO">
                    <option value="ENVIADO">Enviado ao Portal do Titular</option>
                    <option value="RASCUNHO">Rascunho interno</option>
                    <option value="ASSINADO">Já Assinado</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="customBody">Texto livre (usado apenas se escolher &ldquo;Escrever do Zero&rdquo;)</label>
                <textarea
                  id="customBody"
                  name="customBody"
                  placeholder="Você também pode usar variáveis como {{TITULAR_CIVIL}}, {{TITULAR_CPF}}, {{GRAVADORA_CNPJ}}, {{VALOR}}..."
                  style={{ minHeight: 110 }}
                />
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <ScrollText size={15} />
                Gerar Contrato Timbrado (PDF)
              </button>
            </form>
          </div>
        </section>

        {/* CRIAR NOVO MODELO PADRÃO */}
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Criar Novo Modelo Padrão</h2>
              <p>Salve modelos jurídicos reutilizáveis da sua gravadora</p>
            </div>
          </div>
          <div className="panelBody formStack">
            <form action={createContractTemplate} className="formStack">
              <div className="formGrid">
                <div className="field">
                  <label htmlFor="tplName">Nome do modelo *</label>
                  <input id="tplName" name="name" placeholder="Ex: Contrato Exclusivo 360°" required />
                </div>
                <div className="field">
                  <label htmlFor="tplCategory">Categoria</label>
                  <select id="tplCategory" name="category" defaultValue="ARTISTA">
                    <option value="ARTISTA">Artista</option>
                    <option value="COMPOSITOR">Compositor</option>
                    <option value="PARTICIPACAO">Participação / Feat</option>
                    <option value="PERSONALIZADO">Personalizado</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="tplBody">Texto do modelo com variáveis automáticas *</label>
                <textarea
                  id="tplBody"
                  name="body"
                  required
                  style={{ minHeight: 150 }}
                  placeholder="Cole aqui o texto jurídico do seu advogado usando variáveis como {{TITULAR_CIVIL}}, {{TITULAR_CPF}}, {{OBRA_TITULO}}, {{VALOR}}..."
                />
                <span className="fieldHint">
                  Variáveis disponíveis: {CONTRACT_VARIABLES_HELP.join("  ")}
                </span>
              </div>

              <button type="submit" className="btn btnSecondary">
                <Plus size={14} />
                Salvar Novo Modelo
              </button>
            </form>

            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
              <strong style={{ display: "block", fontSize: 13, marginBottom: 8 }}>
                Modelos Cadastrados ({templates.length})
              </strong>
              <div className="formStack" style={{ gap: 8 }}>
                {templates.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div>
                      <span className="cellPrimary" style={{ fontSize: 13 }}>{t.name}</span>
                      <span className="cellSub">{t.category}</span>
                    </div>
                    {isAdmin && !t.isDefault ? (
                      <form action={deleteContractTemplate}>
                        <input type="hidden" name="templateId" value={t.id} />
                        <button type="submit" className="btn btnGhost btnSm" title="Excluir modelo">
                          <Trash2 size={13} />
                        </button>
                      </form>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* CONTRATOS EMITIDOS */}
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Contratos Emitidos ({contracts.length})</h2>
            <p>Acesse o papel timbrado em PDF ou atualize o status de assinatura</p>
          </div>
        </div>
        <div className="tableWrap">
          {contracts.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th>Protocolo / Título</th>
                  <th>Titular</th>
                  <th>Obra / Valor</th>
                  <th>Status</th>
                  <th className="textRight">Ações</th>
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
                    <td>{c.partyUser.name}</td>
                    <td>
                      <span className="cellPrimary">{c.workTitle || "—"}</span>
                      {c.amount ? <span className="cellSub tabular">{formatBRL(c.amount)}</span> : null}
                    </td>
                    <td>
                      <form action={updateContractStatus} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <input type="hidden" name="contractId" value={c.id} />
                        <select
                          name="status"
                          defaultValue={c.status}
                          style={{
                            background: "var(--bg-input)",
                            border: "1px solid var(--border-default)",
                            borderRadius: 6,
                            padding: "4px 8px",
                            fontSize: 12,
                          }}
                        >
                          <option value="RASCUNHO">Rascunho</option>
                          <option value="ENVIADO">Enviado</option>
                          <option value="ASSINADO">Assinado</option>
                          <option value="CANCELADO">Cancelado</option>
                        </select>
                        <button type="submit" className="btn btnSecondary btnSm">
                          OK
                        </button>
                      </form>
                    </td>
                    <td className="textRight">
                      <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        <Link href={`/contrato/${c.id}`} className="btn btnPrimary btnSm">
                          <FileText size={13} />
                          PDF Timbrado
                        </Link>
                        {isAdmin ? (
                          <form action={deleteContract}>
                            <input type="hidden" name="contractId" value={c.id} />
                            <button type="submit" className="btn btnDanger btnSm" title="Excluir contrato">
                              <Trash2 size={13} />
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Nenhum contrato emitido ainda</h3>
              <p>Use o gerador acima para criar seu primeiro contrato timbrado automático.</p>
            </div>
          )}
        </div>
      </section>
    </LabelShell>
  );
}
