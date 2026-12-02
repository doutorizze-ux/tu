export function formatBRL(value: number | null | undefined) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value ?? 0);
}

export function formatDateBR(date: Date | string | null | undefined) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatMonthYear(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "numeric",
  }).format(d);
}

export function releaseStatusLabel(status: string) {
  switch (status) {
    case "DRAFT":
      return "Rascunho";
    case "READY":
      return "Pronto p/ Envio";
    case "SUBMITTED":
      return "Em Distribuição";
    case "DELIVERED":
      return "Publicado";
    case "FAILED":
      return "Erro no Envio";
    default:
      return status;
  }
}

export function releaseStatusBadge(status: string) {
  switch (status) {
    case "DELIVERED":
      return "badgeSuccess";
    case "SUBMITTED":
      return "badgeBrand";
    case "READY":
      return "badgeGold";
    case "FAILED":
      return "badgeDanger";
    default:
      return "badgeNeutral";
  }
}

export function clearanceStatusLabel(status: string) {
  switch (status) {
    case "EM_NEGOCIACAO":
      return "Em negociação";
    case "APROVADO":
      return "Aprovado";
    case "AGENDADO":
      return "Pagamento agendado";
    case "PAGO":
      return "Pago";
    case "CANCELADO":
      return "Cancelado";
    default:
      return status;
  }
}

export function clearanceStatusBadge(status: string) {
  switch (status) {
    case "PAGO":
      return "badgeSuccess";
    case "AGENDADO":
      return "badgeBrand";
    case "APROVADO":
      return "badgeGold";
    case "CANCELADO":
      return "badgeDanger";
    default:
      return "badgeWarning";
  }
}

export function clearanceTypeLabel(type: string) {
  switch (type) {
    case "COMPOSICAO":
      return "Liberação de Composição";
    case "FONOGRAMA":
      return "Liberação de Fonograma";
    case "ADIANTAMENTO":
      return "Adiantamento / Luvas";
    case "PARTICIPACAO":
      return "Participação / Feat";
    case "EXCLUSIVIDADE":
      return "Exclusividade de Obra";
    default:
      return "Outro Acordo";
  }
}

export function roleLabel(role: string) {
  switch (role) {
    case "ADMIN":
      return "Admin Master";
    case "OPERATOR":
      return "Funcionário Tunix";
    case "ARTIST":
      return "Artista";
    case "COMPOSER":
      return "Compositor";
    case "PRODUCER":
      return "Produtor";
    case "LABEL":
      return "Gravadora";
    case "FEATURED":
      return "Participação";
    default:
      return role;
  }
}

export function platformLabel(platform: string) {
  const map: Record<string, string> = {
    SPOTIFY: "Spotify",
    APPLE_MUSIC: "Apple Music",
    YOUTUBE_MUSIC: "YouTube Music",
    DEEZER: "Deezer",
    TIKTOK: "TikTok",
    AMAZON_MUSIC: "Amazon Music",
    TIDAL: "Tidal",
    INSTAGRAM: "Instagram / Facebook",
    SUA_MUSICA: "Sua Música",
  };
  return map[platform.toUpperCase()] ?? platform;
}

export function payoutCategoryLabel(category: string) {
  switch (category) {
    case "ROYALTIES":
      return "Royalties";
    case "LIBERACAO":
      return "Liberação de Obra";
    case "MISTO":
      return "Royalties + Liberação";
    default:
      return category;
  }
}
