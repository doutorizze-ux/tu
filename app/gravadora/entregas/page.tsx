import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  convertSubmissionToRelease,
  deleteSubmission,
  updateSubmissionStatus,
} from "../../actions/submissions";
import { LabelShell, PageHeader } from "../../components/app-shell";
import { requirePermission } from "../../lib/auth";
import { formatDateBR } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

function submissionBadge(status: string) {
  switch (status) {
    case "CONVERTIDO":
    case "APROVADO":
      return "badgeSuccess";
    case "EM_ANALISE":
      return "badgeBrand";
    case "AJUSTE_SOLICITADO":
      return "badgeDanger";
    default:
      return "badgeGold";
  }
}

export default async function LabelInboxSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string }>;
}) {
  await requirePermission("CATALOGO");
  const [params, submissions] = await Promise.all([
    searchParams,
    prisma.materialSubmission.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: true },
    }),
  ]);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Caixa de Entrada A&R"
        title="Materiais Recebidos do Elenco"
        description="Receba músicas, EPs, álbuns e guias enviados pelos artistas e compositores pelo Portal. Converta em lançamento oficial do catálogo com 1 clique."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          {params.sucesso === "excluido"
            ? "Entrega removida da caixa de entrada."
            : "Status e retorno atualizados para o titular no Portal!"}
        </div>
      ) : null}

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Entregas Recebidas ({submissions.length})</h2>
            <p>Organizado por data de envio</p>
          </div>
        </div>
        <div className="tableWrap">
          {submissions.length ? (
            <table className="dataTable">
              <thead>
                <tr>
                  <th style={{ minWidth: 200 }}>Projeto / Titular</th>
                  <th>Arquivos &amp; Links</th>
                  <th>Status</th>
                  <th style={{ minWidth: 230 }}>Triagem / Recado</th>
                  <th className="textRight">Ação</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="cellPrimary">{s.title}</span>
                      <span className="cellSub">
                        {s.user.name} • {s.format} • {s.genre}
                      </span>
                      <span className="cellSub">
                        Enviado em {formatDateBR(s.createdAt)}
                        {s.suggestedDate ? ` • Data sug: ${s.suggestedDate}` : ""}
                      </span>
                      {s.composersText ? (
                        <span className="cellSub">Comp: {s.composersText}</span>
                      ) : null}
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {s.audioFileName ? (
                        <span className="cellPrimary">Áudio: {s.audioFileName}</span>
                      ) : null}
                      {s.coverFileName ? (
                        <span className="cellSub">Capa: {s.coverFileName}</span>
                      ) : null}
                      {s.driveLink ? (
                        <a
                          href={s.driveLink}
                          target="_blank"
                          rel="noreferrer"
                          className="badge badgeBrand"
                          style={{ marginTop: 4 }}
                        >
                          Abrir Pasta Drive <ExternalLink size={11} />
                        </a>
                      ) : null}
                      {!s.audioFileName && !s.coverFileName && !s.driveLink ? (
                        <span className="cellSub">Apenas informações</span>
                      ) : null}
                    </td>
                    <td>
                      <span className={`badge ${submissionBadge(s.status)}`}>
                        {s.status}
                      </span>
                    </td>
                    <td>
                      <form
                        action={updateSubmissionStatus}
                        style={{ display: "flex", flexDirection: "column", gap: 6 }}
                      >
                        <input type="hidden" name="submissionId" value={s.id} />
                        <select
                          name="status"
                          defaultValue={s.status}
                          style={{
                            background: "var(--bg-input)",
                            border: "1px solid var(--border-default)",
                            borderRadius: 6,
                            padding: "5px 8px",
                            fontSize: 12,
                          }}
                        >
                          <option value="RECEBIDO">Recebido</option>
                          <option value="EM_ANALISE">Em Análise</option>
                          <option value="APROVADO">Aprovado</option>
                          <option value="AJUSTE_SOLICITADO">Pedir Ajuste</option>
                          <option value="CONVERTIDO">Convertido</option>
                        </select>
                        <div style={{ display: "flex", gap: 6 }}>
                          <input
                            name="staffNote"
                            defaultValue={s.staffNote || ""}
                            placeholder="Recado para o artista..."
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
                            OK
                          </button>
                        </div>
                      </form>
                    </td>
                    <td className="textRight">
                      <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        {s.convertedReleaseId ? (
                          <Link
                            href={`/gravadora/lancamentos/${s.convertedReleaseId}`}
                            className="btn btnSecondary btnSm"
                          >
                            Ver Lançamento
                          </Link>
                        ) : (
                          <form action={convertSubmissionToRelease}>
                            <input type="hidden" name="submissionId" value={s.id} />
                            <button type="submit" className="btn btnPrimary btnSm">
                              <Sparkles size={13} />
                              Virar Lançamento
                            </button>
                          </form>
                        )}
                        <form action={deleteSubmission}>
                          <input type="hidden" name="submissionId" value={s.id} />
                          <button type="submit" className="btn btnDanger btnSm" title="Excluir entrega">
                            <Trash2 size={13} />
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="emptyState">
              <h3>Caixa de entrada A&amp;R vazia</h3>
              <p>Quando artistas ou compositores enviarem músicas/materiais pelo Portal, tudo aparecerá organizado aqui.</p>
            </div>
          )}
        </div>
      </section>
    </LabelShell>
  );
}
