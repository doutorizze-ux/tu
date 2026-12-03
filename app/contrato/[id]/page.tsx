import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "../../components/print-button";
import { isLabelStaff, requireUser } from "../../lib/auth";
import { formatDateBR } from "../../lib/format";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function OfficialContractDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [user, { id }, settings] = await Promise.all([
    requireUser(),
    params,
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
  ]);

  const contract = await prisma.contract.findUnique({
    where: { id },
    include: {
      partyUser: { include: { profile: true } },
    },
  });

  if (!contract) {
    notFound();
  }

  const staff = isLabelStaff(user);
  if (!staff && contract.partyUserId !== user.id) {
    redirect("/portal/contratos");
  }

  const backHref = staff ? "/gravadora/contratos" : "/portal/contratos";

  return (
    <div className="docShell">
      <div className="docToolbar noPrint">
        <Link href={backHref} className="btn btnSecondary">
          <ArrowLeft size={15} />
          Voltar aos Contratos
        </Link>
        <PrintButton label="Imprimir / Salvar PDF Timbrado" />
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
            <h1 style={{ fontSize: 18, marginBottom: 4 }}>Instrumento Jurídico</h1>
            <div className="docMeta tabular">
              Protocolo: <strong>{contract.code}</strong>
              <br />
              Emissão: {formatDateBR(contract.createdAt)}
              <br />
              Status: <strong>{contract.status}</strong>
            </div>
          </div>
        </header>

        <div
          style={{
            marginBottom: 24,
            paddingBottom: 14,
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          <h2 style={{ fontSize: 17, marginBottom: 4 }}>{contract.title}</h2>
          <div className="docMeta">
            Parte Contratada: <strong>{contract.partyUser.profile?.fullName || contract.partyUser.name}</strong> ({contract.partyUser.name})
            {contract.partyUser.profile?.cpf ? ` • CPF/CNPJ: ${contract.partyUser.profile.cpf}` : ""}
            {contract.workTitle ? ` • Obra/Projeto: ${contract.workTitle}` : ""}
          </div>
        </div>

        <div
          style={{
            whiteSpace: "pre-wrap",
            fontSize: 13,
            lineHeight: 1.75,
            color: "#111827",
            textAlign: "justify",
          }}
        >
          {contract.renderedBody}
        </div>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 36,
            marginTop: 56,
            paddingTop: 12,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ borderTop: "1px solid #374151", paddingTop: 8, fontSize: 12 }}>
              <strong>{settings?.legalName || "Tunix Gravadora e Entretenimento LTDA"}</strong>
              <br />
              <span style={{ color: "#4b5563" }}>
                CONTRATANTE (GRAVADORA) {settings?.cnpj ? `• CNPJ ${settings.cnpj}` : ""}
              </span>
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ borderTop: "1px solid #374151", paddingTop: 8, fontSize: 12 }}>
              <strong>{contract.partyUser.profile?.fullName || contract.partyUser.name}</strong>
              <br />
              <span style={{ color: "#4b5563" }}>
                CONTRATADO(A) {contract.partyUser.profile?.cpf ? `• CPF/CNPJ ${contract.partyUser.profile.cpf}` : ""}
              </span>
            </div>
          </div>

          <div style={{ textAlign: "center", marginTop: 16 }}>
            <div style={{ borderTop: "1px solid #9ca3af", paddingTop: 8, fontSize: 11.5, color: "#4b5563" }}>
              Testemunha 1 — Nome e CPF
            </div>
          </div>

          <div style={{ textAlign: "center", marginTop: 16 }}>
            <div style={{ borderTop: "1px solid #9ca3af", paddingTop: 8, fontSize: 11.5, color: "#4b5563" }}>
              Testemunha 2 — Nome e CPF
            </div>
          </div>
        </section>

        <footer className="docFooter">
          <span>{settings?.labelName || "Tunix Records"} • Papel Timbrado Oficial</span>
          <span>Protocolo {contract.code}</span>
        </footer>
      </article>
    </div>
  );
}
