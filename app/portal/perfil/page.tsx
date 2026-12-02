import { PageHeader, PortalShell } from "../../components/app-shell";
import { ProfileEditor } from "../../components/profile-editor";
import { requirePortalUser } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function PortalProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [user, params] = await Promise.all([requirePortalUser(), searchParams]);

  return (
    <PortalShell>
      <PageHeader
        eyebrow="Minha Conta"
        title="Meu Perfil &amp; Dados de Recebimento"
        description="Mantenha seus dados pessoais, chave Pix e senha sempre atualizados para os repasses da Tunix Records."
      />
      <ProfileEditor
        user={user}
        showBankFields={true}
        sucesso={params.sucesso}
        erro={params.erro}
      />
    </PortalShell>
  );
}
