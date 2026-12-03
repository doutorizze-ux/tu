export const STAFF_PERMISSIONS = [
  {
    code: "CATALOGO",
    label: "Catálogo & Lançamentos",
    description: "Subir músicas, editar metadados, splits e enviar para distribuição global.",
  },
  {
    code: "ELENCO",
    label: "Elenco & Titulares",
    description: "Cadastrar e editar artistas e compositores (sem acesso à equipe interna).",
  },
  {
    code: "LIBERACOES",
    label: "Valores de Liberação",
    description: "Cadastrar valores combinados e atualizar status de liberações.",
  },
  {
    code: "ROYALTIES",
    label: "Royalties & Rateios",
    description: "Lançar relatórios financeiros e importar CSV de royalties.",
  },
  {
    code: "REPASSES",
    label: "Tesouraria & Repasses",
    description: "Visualizar saldos do elenco e registrar pagamentos Pix/TED.",
  },
  {
    code: "CONTRATOS",
    label: "Contratos Jurídicos",
    description: "Gerar contratos timbrados, criar modelos jurídicos e controlar assinaturas.",
  },
  {
    code: "AUDITORIA",
    label: "Auditoria & Logs",
    description: "Consultar o histórico de ações e rastreabilidade do escritório.",
  },
  {
    code: "CONFIGURACOES",
    label: "Configurações & Rede",
    description: "Alterar dados do CNPJ/selo e gerenciar a conexão de distribuição.",
  },
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number]["code"];

export const DEFAULT_OPERATOR_PERMISSIONS: StaffPermission[] = [
  "CATALOGO",
  "ELENCO",
];

export function parsePermissions(raw: string | null | undefined): StaffPermission[] {
  if (!raw) return DEFAULT_OPERATOR_PERMISSIONS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_OPERATOR_PERMISSIONS;
    const validCodes = new Set<string>(STAFF_PERMISSIONS.map((p) => p.code));
    return parsed.filter((item): item is StaffPermission => typeof item === "string" && validCodes.has(item));
  } catch {
    return DEFAULT_OPERATOR_PERMISSIONS;
  }
}

export function userHasPermission(
  user: { roles: Array<{ role: string }>; permissions?: string | null } | null | undefined,
  permission: StaffPermission
): boolean {
  if (!user) return false;
  if (user.roles.some((r) => r.role === "ADMIN")) return true;
  if (!user.roles.some((r) => r.role === "OPERATOR")) return false;
  return parsePermissions(user.permissions).includes(permission);
}
