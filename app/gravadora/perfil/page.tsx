import { LabelShell, PageHeader } from "../../components/app-shell";
import { ProfileEditor } from "../../components/profile-editor";
import { requireLabelStaff } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function LabelProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const [user, params] = await Promise.all([requireLabelStaff(), searchParams]);

  return (
    <LabelShell>
      <PageHeader
        eyebrow="Minha Conta"
        title="Meu Perfil Corporativo"
        description="Atualize seus dados de identificação e mantenha sua senha de acesso protegida."
      />
      <ProfileEditor
        user={user}
        showBankFields={false}
        sucesso={params.sucesso}
        erro={params.erro}
      />
    </LabelShell>
  );
}
