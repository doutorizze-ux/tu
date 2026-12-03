import { roleLabel } from "../lib/format";
import { isLabelAdmin, requireLabelStaff, requirePortalUser } from "../lib/auth";
import { userHasPermission } from "../lib/permissions";
import { type NavGroupDef, type NavItemDef, ShellClient } from "./shell-client";

const PORTAL_NAV_GROUPS: NavGroupDef[] = [
  {
    label: "Minha Conta",
    items: [
      { href: "/portal", label: "Resumo Financeiro", icon: "wallet" },
      { href: "/portal/royalties", label: "Meus Royalties", icon: "royalties" },
      { href: "/portal/liberacoes", label: "Valores de Liberação", icon: "clearances" },
      { href: "/portal/repasses", label: "Repasses Recebidos", icon: "receipt" },
    ],
  },
  {
    label: "Gravadora & Documentos",
    items: [
      { href: "/portal/enviar", label: "Enviar Material (A&R)", icon: "upload" },
      { href: "/portal/contratos", label: "Meus Contratos", icon: "contracts" },
      { href: "/portal/perfil", label: "Meu Perfil & Pix", icon: "profile" },
    ],
  },
];

export async function LabelShell({ children }: { children: React.ReactNode }) {
  const user = await requireLabelStaff();
  const primaryRole = user.roles[0]?.role ?? "OPERATOR";
  const isAdmin = isLabelAdmin(user);

  const labelItems: NavItemDef[] = [
    { href: "/gravadora", label: "Visão Executiva", icon: "dashboard" },
  ];
  if (userHasPermission(user, "CATALOGO")) {
    labelItems.push(
      { href: "/gravadora/lancamentos", label: "Catálogo & Distribuição", icon: "releases" },
      { href: "/gravadora/lancamentos/novo", label: "Subir Lançamento", icon: "upload" },
      { href: "/gravadora/entregas", label: "Materiais A&R", icon: "inbox" }
    );
  }
  if (userHasPermission(user, "ELENCO")) {
    labelItems.push({ href: "/gravadora/elenco", label: "Elenco & Titulares", icon: "roster" });
  }

  const financeItems: NavItemDef[] = [];
  if (userHasPermission(user, "LIBERACOES")) {
    financeItems.push({ href: "/gravadora/liberacoes", label: "Valores de Liberação", icon: "clearances" });
  }
  if (userHasPermission(user, "ROYALTIES")) {
    financeItems.push({ href: "/gravadora/royalties", label: "Royalties & Rateios", icon: "royalties" });
  }
  if (userHasPermission(user, "REPASSES")) {
    financeItems.push({ href: "/gravadora/repasses", label: "Repasses Internos", icon: "payouts" });
  }
  if (userHasPermission(user, "CONTRATOS")) {
    financeItems.push({ href: "/gravadora/contratos", label: "Contratos Jurídicos", icon: "contracts" });
  }

  const governanceItems: NavItemDef[] = [];
  if (isAdmin) {
    governanceItems.push({ href: "/gravadora/equipe", label: "Equipe & Permissões", icon: "roster" });
  }
  if (userHasPermission(user, "CONFIGURACOES")) {
    governanceItems.push({ href: "/gravadora/configuracoes", label: "Gravadora & Distribuição", icon: "settings" });
  }
  if (userHasPermission(user, "AUDITORIA")) {
    governanceItems.push({ href: "/gravadora/auditoria", label: "Auditoria & Logs", icon: "audit" });
  }
  governanceItems.push({ href: "/gravadora/perfil", label: "Meu Perfil", icon: "profile" });

  const groups: NavGroupDef[] = [{ label: "Gravadora", items: labelItems }];
  if (financeItems.length > 0) {
    groups.push({ label: "Financeiro & Direitos", items: financeItems });
  }
  groups.push({ label: "Governança & Conta", items: governanceItems });

  return (
    <ShellClient
      groups={groups}
      subtitle="LABEL OS"
      userName={user.name}
      userRoleLabel={roleLabel(primaryRole)}
      homeHref="/gravadora"
    >
      {children}
    </ShellClient>
  );
}

export async function PortalShell({ children }: { children: React.ReactNode }) {
  const user = await requirePortalUser();
  const primaryRole = user.roles[0]?.role ?? "ARTIST";

  return (
    <ShellClient
      groups={PORTAL_NAV_GROUPS}
      subtitle="PORTAL DO TITULAR"
      userName={user.name}
      userRoleLabel={roleLabel(primaryRole)}
      homeHref="/portal"
    >
      {children}
    </ShellClient>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="pageHeader">
      <div>
        <p className="pageHeaderEyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description ? <p className="pageHeaderDesc">{description}</p> : null}
      </div>
      {actions ? <div className="pageActions">{actions}</div> : null}
    </header>
  );
}
