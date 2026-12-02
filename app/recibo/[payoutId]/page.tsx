import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "../../components/print-button";
import { isLabelStaff, requireUser } from "../../lib/auth";
import { formatBRL, formatDateBR, payoutCategoryLabel } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function PayoutReceiptPage({
  params,
}: {
  params: Promise<{ payoutId: string }>;
}) {
  const [user, { payoutId }, settings] = await Promise.all([
    requireUser(),
    params,
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
  ]);

  const payout = await prisma.payout.findUnique({
    where: { id: payoutId },
    include: {
      user: { include: { profile: true } },
      registeredBy: true,
    },
  });

  if (!payout) {
    notFound();
  }

  const staff = isLabelStaff(user);
  if (!staff && payout.userId !== user.id) {
    redirect("/portal/repasses");
  }

  const backHref = staff ? "/gravadora/repasses" : "/portal/repasses";

  return (
    <div className="docShell">
      <div className="docToolbar noPrint">
        <Link href={backHref} className="btn btnSecondary">
          <ArrowLeft size={15} />
          Voltar aos Repasses
        </Link>
        <PrintButton label="Imprimir / Salvar Recibo PDF" />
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
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <h1 style={{ fontSize: 20, marginBottom: 4 }}>Recibo de Repasse</h1>
            <div className="docMeta tabular">
              Nº {payout.id.slice(-8).toUpperCase()}
              <br />
              Data do pagamento: {formatDateBR(payout.paidAt)}
            </div>
          </div>
        </header>

        <div
          style={{
            padding: "20px 24px",
            borderRadius: 12,
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 26,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#15803d" }}>
              Valor Transferido ({payoutCategoryLabel(payout.category)})
            </span>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 30,
                fontWeight: 800,
                color: "#0f172a",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatBRL(payout.amount)}
            </div>
          </div>
          <span
            style={{
              background: "#16a34a",
              color: "#ffffff",
              padding: "5px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            PAGO VIA {payout.method}
          </span>
        </div>

        <table className="docTable">
          <tbody>
            <tr>
              <th style={{ width: 210 }}>Favorecido (Titular)</th>
              <td>
                <strong>{payout.user.profile?.fullName || payout.user.name}</strong> ({payout.user.name})
              </td>
            </tr>
            <tr>
              <th>CPF / CNPJ do Favorecido</th>
              <td className="tabular">{payout.user.profile?.cpf || "Não informado"}</td>
            </tr>
            <tr>
              <th>Chave Pix / Destino</th>
              <td>{payout.pixKeyUsed || payout.user.profile?.pixKey || "Conta cadastrada"}</td>
            </tr>
            <tr>
              <th>Categoria</th>
              <td>{payoutCategoryLabel(payout.category)}</td>
            </tr>
            <tr>
              <th>Código / Comprovante (E2E)</th>
              <td className="tabular">{payout.referenceCode || "Registrado internamente"}</td>
            </tr>
            <tr>
              <th>Descrição / Competência</th>
              <td>{payout.notes || "Repasse financeiro efetuado pela gravadora Tunix Records."}</td>
            </tr>
            <tr>
              <th>Registrado por</th>
              <td>{payout.registeredBy?.name || "Financeiro Tunix Records"}</td>
            </tr>
          </tbody>
        </table>

        <p className="docMeta" style={{ marginTop: 18 }}>
          Declaramos que a transferência acima foi efetuada por{" "}
          <strong>{settings?.legalName || "Tunix Records"}</strong> em favor do titular identificado,
          dando plena quitação ao valor repassado na categoria especificada.
        </p>

        <footer className="docFooter">
          <span>{settings?.labelName || "Tunix Records"} • Comprovante Digital</span>
          <span>Autenticação: {payout.id}</span>
        </footer>
      </article>
    </div>
  );
}
