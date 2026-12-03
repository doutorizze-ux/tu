import { UploadCloud, CheckCircle2, AlertCircle } from "lucide-react";
import { submitMaterialFromPortal } from "../../actions/submissions";
import { PageHeader, PortalShell } from "../../components/app-shell";
import { requirePortalUser } from "../../lib/auth";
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

function submissionLabel(status: string) {
  switch (status) {
    case "RECEBIDO":
      return "Recebido pela Gravadora";
    case "EM_ANALISE":
      return "Em Análise A&R";
    case "APROVADO":
      return "Aprovado p/ Lançamento";
    case "AJUSTE_SOLICITADO":
      return "Ajuste Solicitado";
    case "CONVERTIDO":
      return "No Catálogo Oficial";
    default:
      return status;
  }
}

export default async function PortalSendMaterialPage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [user, params] = await Promise.all([requirePortalUser(), searchParams]);

  const submissions = await prisma.materialSubmission.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Recepção A&R • Tunix Records"
        title="Enviar Material à Gravadora"
        description="Envie suas masters, capas, guias ou links de álbum/EP diretamente para o escritório da Tunix preparar o lançamento oficial."
      />

      {params.sucesso ? (
        <div className="alert alertSuccess">
          <CheckCircle2 size={16} />
          Material enviado com sucesso! Nossa equipe A&amp;R já recebeu e vai analisar em breve.
        </div>
      ) : null}

      {params.erro ? (
        <div className="alert alertDanger">
          <AlertCircle size={16} />
          Informe o título da música ou projeto para enviar.
        </div>
      ) : null}

      <div className="gridMainAside">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Meus Materiais Enviados ({submissions.length})</h2>
              <p>Acompanhe a análise e recados do escritório</p>
            </div>
          </div>
          <div className="tableWrap">
            {submissions.length ? (
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Projeto / Música</th>
                    <th>Formato</th>
                    <th>Status</th>
                    <th>Retorno da Gravadora</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className="cellPrimary">{s.title}</span>
                        <span className="cellSub">
                          {s.genre} • Enviado em {formatDateBR(s.createdAt)}
                        </span>
                      </td>
                      <td>
                        <span className="badge badgeNeutral">{s.format}</span>
                      </td>
                      <td>
                        <span className={`badge ${submissionBadge(s.status)}`}>
                          {submissionLabel(s.status)}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-secondary)", fontSize: 12.5 }}>
                        {s.staffNote || "Aguardando triagem da equipe A&R."}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="emptyState">
                <h3>Nenhum material enviado ainda</h3>
                <p>Use o formulário ao lado para enviar uma música, EP, álbum ou guia para o escritório da Tunix.</p>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Nova Entrega de Material</h2>
              <p>Chega direto na mesa do nosso escritório</p>
            </div>
          </div>
          <div className="panelBody">
            <form action={submitMaterialFromPortal} className="formStack">
              <div className="field">
                <label htmlFor="title">Título da música / álbum *</label>
                <input id="title" name="title" placeholder="Ex: Novo Single ou DVD 2027" required />
              </div>

              <div className="formGrid">
                <div className="field">
                  <label htmlFor="format">Formato</label>
                  <select id="format" name="format" defaultValue="SINGLE">
                    <option value="SINGLE">Single</option>
                    <option value="EP">EP (várias faixas)</option>
                    <option value="ALBUM">Álbum / DVD</option>
                    <option value="GUIA">Guia / Composição</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="genre">Gênero</label>
                  <input id="genre" name="genre" defaultValue="Sertanejo" />
                </div>
              </div>

              <div className="field">
                <label htmlFor="suggestedDate">Data desejada de lançamento (opcional)</label>
                <input id="suggestedDate" name="suggestedDate" type="date" />
              </div>

              <div className="field">
                <label htmlFor="composersText">Compositores / Participações (Feat)</label>
                <input
                  id="composersText"
                  name="composersText"
                  placeholder="Ex: Rafael Mendes, João Silva (Feat Maria)"
                />
              </div>

              <div className="field">
                <label htmlFor="audioFile">Áudio Master / Guia (WAV, FLAC ou MP3)</label>
                <input id="audioFile" name="audioFile" type="file" accept="audio/*" />
              </div>

              <div className="field">
                <label htmlFor="coverFile">Capa (JPG ou PNG — opcional)</label>
                <input id="coverFile" name="coverFile" type="file" accept="image/*" />
              </div>

              <div className="field">
                <label htmlFor="driveLink">Link Google Drive / Dropbox (ideal p/ EP ou Álbum)</label>
                <input
                  id="driveLink"
                  name="driveLink"
                  type="url"
                  placeholder="https://drive.google.com/..."
                />
              </div>

              <div className="field">
                <label htmlFor="notes">Observações para a equipe A&amp;R</label>
                <textarea
                  id="notes"
                  name="notes"
                  placeholder="Informações sobre ordem das faixas, letra, estratégia..."
                />
              </div>

              <button type="submit" className="btn btnPrimary btnBlock">
                <UploadCloud size={15} />
                Enviar para a Gravadora
              </button>
            </form>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
