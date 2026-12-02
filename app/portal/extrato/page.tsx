import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "../../components/print-button";
import { isLabelStaff, requireUser } from "../../lib/auth";
import {
  clearanceStatusLabel,
  formatBRL,
  formatDateBR,
  payoutCategoryLabel,
  platformLabel,
  roleLabel,
} from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function OfficialStatementPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const [currentUser, params, settings] = await Promise.all([
    requireUser(),
    searchParams,
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
  ]);

  const staff = isLabelStaff(currentUser);
  const targetUserId = staff && params.userId ? params.userId : currentUser.id;

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    include: { profile: true, roles: true },
  });

  if (!targetUser) {
    return null;
  }

  const [royalties, clearances, payouts] = await Promise.all([
    prisma.royaltyParticipant.findMany({
      where: { userId: targetUser.id },
      include: { statement: { include: { release: true } } },
      orderBy: { statement: { periodStart: "desc" } },
    }),
    prisma.clearance.findMany({
      where: { beneficiaryId: targetUser.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payout.findMany({
      where: { userId: targetUser.id },
      orderBy: { paidAt: "desc" },
    }),
  ]);

  const totalRoyalties = royalties.reduce((acc, r) => acc + r.amount, 0);
  const totalPaid = payouts.reduce((acc, p) => acc + p.amount, 0);
  const backHref = staff && params.userId ? `/gravadora/elenco/${targetUser.id}` : "/portal";

  return (
    <div className="docShell">
      <div className="docToolbar noPrint">
        <Link href={backHref} className="btn btnSecondary">
          <ArrowLeft size={15} />
          Voltar ao Sistema
        </Link>
        <PrintButton label="Imprimir / Salvar PDF" />
      </div>

      <article className="docSheet">
        <header className="docHeader">
          <div>
            <img
              src="/brand/tunix-wordmark.png"
              alt={settings?.labelName || "Tunix Records"}
              className="docLogo"
            />
            <div className="docMeta">
              <strong>{settings?.legalName || "Tunix Gravadora e Entretenimento LTDA"}</strong>
              <br />
              {settings?.cnpj ? `CNPJ: ${settings.cnpj}` : "Selo: Tunix Records"}
              {settings?.contactEmail ? ` • ${settings.contactEmail}` : ""}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <h1 style={{ fontSize: 20, marginBottom: 4 }}>Demonstrativo Financeiro</h1>
            <div className="docMeta">
              Emitido em {formatDateBR(new Date())}
              <br />
              Documento oficial do Portal do Titular
            </div>
          </div>
        </header>

        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
            padding: "14px 16px",
            borderRadius: 10,
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
            marginBottom: 22,
          }}
        >
          <div className="docMeta">
            <strong style={{ color: "#0f172a", fontSize: 14 }}>{targetUser.name}</strong>
            <br />
            {targetUser.profile?.fullName || targetUser.name} •{" "}
            {roleLabel(targetUser.roles[0]?.role || "ARTIST")}
            <br />
            {targetUser.email}
            {targetUser.profile?.cpf ? ` • CPF/CNPJ: ${targetUser.profile.cpf}` : ""}
          </div>
          <div className="docMeta" style={{ textAlign: "right" }}>
            <strong style={{ color: "#0f172a" }}>Dados de Recebimento</strong>
            <br />
            Pix ({targetUser.profile?.pixType || "Chave"}):{" "}
            {targetUser.profile?.pixKey || "Não cadastrada"}
            {targetUser.profile?.bankInfo ? (
              <>
                <br />
                {targetUser.profile.bankInfo}
              </>
            ) : null}
          </div>
        </section>

        <section className="docSummaryGrid">
          <div className="docSummaryBox">
            <span>Saldo Disponível</span>
            <strong>{formatBRL(targetUser.balance)}</strong>
          </div>
          <div className="docSummaryBox">
            <span>Total Acumulado Royalties</span>
            <strong>{formatBRL(totalRoyalties)}</strong>
          </div>
          <div className="docSummaryBox">
            <span>Total Já Repassado</span>
            <strong>{formatBRL(totalPaid)}</strong>
          </div>
        </section>

        <h2 style={{ fontSize: 15, marginBottom: 10 }}>1. Extrato de Royalties</h2>
        {royalties.length ? (
          <table className="docTable">
            <thead>
              <tr>
                <th>Obra</th>
                <th>Plataforma</th>
                <th>Período</th>
                <th className="textRight">Split</th>
                <th className="textRight">Valor Líquido</th>
              </tr>
            </thead>
            <tbody>
              {royalties.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.statement.release.title}</strong>
                  </td>
                  <td>{platformLabel(r.statement.platform)}</td>
                  <td className="tabular">
                    {formatDateBR(r.statement.periodStart)} — {formatDateBR(r.statement.periodEnd)}
                  </td>
                  <td className="textRight tabular">{r.share}%</td>
                  <td className="textRight tabular" style={{ fontWeight: 700 }}>
                    {formatBRL(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="docMeta" style={{ marginBottom: 24 }}>
            Nenhum relatório de royalties registrado até o momento.
          </p>
        )}

        <h2 style={{ fontSize: 15, marginBottom: 10 }}>2. Valores de Liberação</h2>
        {clearances.length ? (
          <table className="docTable">
            <thead>
              <tr>
                <th>Acordo / Obra</th>
                <th>Previsão / Pagamento</th>
                <th>Status</th>
                <th className="textRight">Valor</th>
              </tr>
            </thead>
            <tbody>
              {clearances.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  <td className="tabular">
                    {c.paidAt ? `Pago em ${formatDateBR(c.paidAt)}` : formatDateBR(c.dueDate)}
                  </td>
                  <td>{clearanceStatusLabel(c.status)}</td>
                  <td className="textRight tabular" style={{ fontWeight: 700 }}>
                    {formatBRL(c.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="docMeta" style={{ marginBottom: 24 }}>
            Nenhum valor de liberação registrado.
          </p>
        )}

        <h2 style={{ fontSize: 15, marginBottom: 10 }}>3. Histórico de Repasses Efetuados</h2>
        {payouts.length ? (
          <table className="docTable">
            <thead>
              <tr>
                <th>Data</th>
                <th>Categoria</th>
                <th>Referência / Descrição</th>
                <th className="textRight">Valor Pago</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="tabular">{formatDateBR(p.paidAt)}</td>
                  <td>{payoutCategoryLabel(p.category)}</td>
                  <td>
                    {p.notes || "Repasse financeiro"}
                    {p.referenceCode ? ` (Ref: ${p.referenceCode})` : ""}
                  </td>
                  <td className="textRight tabular" style={{ fontWeight: 700 }}>
                    {formatBRL(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="docMeta">Nenhum repasse registrado até o momento.</p>
        )}

        <footer className="docFooter">
          <span>{settings?.legalName || "Tunix Records"} — Documento gerado eletronicamente</span>
          <span>Confidencial • Uso exclusivo do titular e da gravadora</span>
        </footer>
      </article>
    </div>
  );
}
