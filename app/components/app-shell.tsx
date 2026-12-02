import { roleLabel } from "../lib/format";
import { requireLabelStaff, requirePortalUser } from "../lib/auth";
import { type NavGroupDef, ShellClient } from "./shell-client";

const LABEL_NAV_GROUPS: NavGroupDef[] = [
  {
    label: "Gravadora",
    items: [
      { href: "/gravadora", label: "Visão Executiva", icon: "dashboard" },
      { href: "/gravadora/lancamentos", label: "Catálogo & TooLost", icon: "releases" },
      { href: "/gravadora/lancamentos/novo", label: "Subir Lançamento", icon: "upload" },
      { href: "/gravadora/elenco", label: "Elenco & Titulares", icon: "roster" },
    ],
  },
  {
    label: "Financeiro & Direitos",
    items: [
      { href: "/gravadora/liberacoes", label: "Valores de Liberação", icon: "clearances" },
      { href: "/gravadora/royalties", label: "Royalties & Rateios", icon: "royalties" },
      { href: "/gravadora/repasses", label: "Repasses Internos", icon: "payouts" },
    ],
  },
  {
    label: "Sistema",
    items: [
      { href: "/gravadora/configuracoes", label: "Gravadora & TooLost", icon: "settings" },
    ],
  },
];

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
];

export async function LabelShell({ children }: { children: React.ReactNode }) {
  const user = await requireLabelStaff();
  const primaryRole = user.roles[0]?.role ?? "OPERATOR";

  return (
    <ShellClient
      groups={LABEL_NAV_GROUPS}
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
