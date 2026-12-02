import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LabelShell, PageHeader } from "../../../components/app-shell";
import { prisma } from "../../../lib/prisma";
import { ReleaseWizard, type LabelDefaults, type RosterOption } from "./release-wizard";

export const dynamic = "force-dynamic";

export default async function NewLabelReleasePage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const [params, settings, users] = await Promise.all([
    searchParams,
    prisma.labelSettings.findUnique({ where: { id: "default" } }),
    prisma.user.findMany({
      where: {
        isActive: true,
        roles: { some: { role: { in: ["ARTIST", "COMPOSER"] } } },
      },
      include: { roles: true, profile: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const roster: RosterOption[] = users.map((u) => ({
    id: u.id,
    name: u.profile?.displayName || u.name,
    email: u.email,
    role: u.roles[0]?.role || "ARTIST",
  }));

  const currentYear = new Date().getFullYear();
  const defaults: LabelDefaults = {
    labelName: settings?.labelName || "Tunix Records",
    legalName: settings?.legalName || "Tunix Gravadora e Entretenimento LTDA",
    cnpj: settings?.cnpj || "",
    defaultPLine: settings?.defaultPLine || `${currentYear} Tunix Records`,
    defaultCLine: settings?.defaultCLine || `${currentYear} Tunix Records`,
    defaultTerritories: settings?.defaultTerritories || "WORLDWIDE",
    defaultLanguage: settings?.defaultLanguage || "pt-BR",
  };

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Distribuição Rápida"
        title="Subir Novo Lançamento"
        description="Fluxo otimizado para o escritório da gravadora: 3 passos limpos, sem burocracia e integrado à rede de distribuição."
        actions={
          <Link href="/gravadora/lancamentos" className="btn btnSecondary">
            <ArrowLeft size={15} />
            Voltar ao Catálogo
          </Link>
        }
      />

      {params.erro ? (
        <div className="alert alertDanger">
          Informe pelo menos o título da música e o artista principal para continuar.
        </div>
      ) : null}

      <ReleaseWizard roster={roster} defaults={defaults} />
    </LabelShell>
  );
}
