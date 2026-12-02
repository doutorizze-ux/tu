import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  console.log("Seeding Tunix Label OS database...");

  // 1. Configurações padrão da gravadora
  await prisma.labelSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      labelName: "Tunix Records",
      legalName: "Tunix Gravadora e Entretenimento LTDA",
      cnpj: "00.000.000/0001-00",
      defaultPLine: "2026 Tunix Records",
      defaultCLine: "2026 Tunix Records",
      defaultTerritories: "WORLDWIDE",
      defaultLanguage: "pt-BR",
      autoAssignIsrc: true,
      autoAssignUpc: true,
      contactEmail: "contato@tunix.com.br",
      contactPhone: "(11) 99999-0000",
    },
  });

  // 2. Diretor / Admin da Gravadora
  const admin = await prisma.user.upsert({
    where: { email: "diretoria@tunix.com.br" },
    update: {},
    create: {
      name: "Diretoria Tunix",
      email: "diretoria@tunix.com.br",
      password: hashPassword("tunix2026"),
      roles: { create: [{ role: "ADMIN" }] },
      profile: {
        create: {
          displayName: "Diretoria Tunix",
          fullName: "Diretoria Executiva Tunix Records",
          city: "São Paulo",
          state: "SP",
        },
      },
    },
  });

  // 3. Operador interno de A&R / Distribuição
  await prisma.user.upsert({
    where: { email: "operacao@tunix.com.br" },
    update: {},
    create: {
      name: "Equipe A&R Tunix",
      email: "operacao@tunix.com.br",
      password: hashPassword("tunix2026"),
      roles: { create: [{ role: "OPERATOR" }] },
      profile: {
        create: {
          displayName: "Operações & Catálogo",
          fullName: "Núcleo de Distribuição Tunix",
          city: "Goiânia",
          state: "GO",
        },
      },
    },
  });

  // 4. Artista do elenco
  const artist = await prisma.user.upsert({
    where: { email: "artista@tunix.com.br" },
    update: {},
    create: {
      name: "Lucas Vianna",
      email: "artista@tunix.com.br",
      password: hashPassword("artista2026"),
      balance: 4820.5,
      roles: { create: [{ role: "ARTIST" }] },
      profile: {
        create: {
          displayName: "Lucas Vianna",
          fullName: "Lucas Vianna de Oliveira",
          cpf: "123.456.789-00",
          phone: "(62) 99812-3456",
          city: "Goiânia",
          state: "GO",
          pixType: "CPF",
          pixKey: "123.456.789-00",
          contractNotes: "Contrato artístico exclusivo Tunix Records — Split padrão 50/50 sobre líquido fonográfico.",
        },
      },
    },
  });

  // 5. Compositor do elenco
  const composer = await prisma.user.upsert({
    where: { email: "compositor@tunix.com.br" },
    update: {},
    create: {
      name: "Rafael Mendes",
      email: "compositor@tunix.com.br",
      password: hashPassword("compositor2026"),
      balance: 2150.0,
      roles: { create: [{ role: "COMPOSER" }] },
      profile: {
        create: {
          displayName: "Rafael Mendes",
          fullName: "Rafael Mendes Souza",
          cpf: "987.654.321-11",
          phone: "(11) 98765-4321",
          city: "São Paulo",
          state: "SP",
          pixType: "EMAIL",
          pixKey: "rafael.mendes@email.com",
          contractNotes: "Compositor parceiro — Liberações combinadas por obra + participação autoral.",
        },
      },
    },
  });

  // 6. Lançamentos de exemplo no catálogo da gravadora
  const existingReleases = await prisma.release.count();
  if (existingReleases === 0) {
    const rel1 = await prisma.release.create({
      data: {
        ownerId: admin.id,
        title: "Noite em Goiânia (Ao Vivo)",
        trackTitle: "Noite em Goiânia (Ao Vivo)",
        versionTitle: "Ao Vivo",
        artistName: "Lucas Vianna",
        primaryArtistLegalName: "Lucas Vianna de Oliveira",
        labelName: "Tunix Records",
        rightsHolderName: "Tunix Gravadora e Entretenimento LTDA",
        rightsHolderDocument: "00.000.000/0001-00",
        genre: "Sertanejo",
        language: "pt-BR",
        releaseType: "SINGLE",
        releaseDate: new Date("2026-08-15T00:00:00Z"),
        pLine: "2026 Tunix Records",
        cLine: "2026 Tunix Records",
        copyrightYear: 2026,
        territories: "WORLDWIDE",
        isrc: "BR-TNX-26-00001",
        upc: "7891234560012",
        status: "DELIVERED",
        platforms: {
          create: [
            { platform: "SPOTIFY", status: "LIVE" },
            { platform: "APPLE_MUSIC", status: "LIVE" },
            { platform: "YOUTUBE_MUSIC", status: "LIVE" },
            { platform: "DEEZER", status: "LIVE" },
            { platform: "TIKTOK", status: "LIVE" },
          ],
        },
        contributors: {
          create: [
            { name: "Lucas Vianna", role: "ARTIST", royaltyShare: 50, email: artist.email, userId: artist.id },
            { name: "Rafael Mendes", role: "COMPOSER", royaltyShare: 20, email: composer.email, userId: composer.id },
            { name: "Tunix Records", role: "LABEL", royaltyShare: 30 },
          ],
        },
      },
    });

    const rel2 = await prisma.release.create({
      data: {
        ownerId: admin.id,
        title: "Sinal Vermelho",
        trackTitle: "Sinal Vermelho",
        artistName: "Lucas Vianna",
        primaryArtistLegalName: "Lucas Vianna de Oliveira",
        labelName: "Tunix Records",
        rightsHolderName: "Tunix Gravadora e Entretenimento LTDA",
        rightsHolderDocument: "00.000.000/0001-00",
        genre: "Sertanejo",
        language: "pt-BR",
        releaseType: "SINGLE",
        releaseDate: new Date("2026-10-10T00:00:00Z"),
        pLine: "2026 Tunix Records",
        cLine: "2026 Tunix Records",
        copyrightYear: 2026,
        territories: "WORLDWIDE",
        isrc: "BR-TNX-26-00002",
        upc: "7891234560029",
        status: "SUBMITTED",
        platforms: {
          create: [
            { platform: "SPOTIFY", status: "DELIVERED" },
            { platform: "APPLE_MUSIC", status: "DELIVERED" },
            { platform: "YOUTUBE_MUSIC", status: "DELIVERED" },
            { platform: "TIKTOK", status: "DELIVERED" },
          ],
        },
        contributors: {
          create: [
            { name: "Lucas Vianna", role: "ARTIST", royaltyShare: 45, email: artist.email, userId: artist.id },
            { name: "Rafael Mendes", role: "COMPOSER", royaltyShare: 25, email: composer.email, userId: composer.id },
            { name: "Tunix Records", role: "LABEL", royaltyShare: 30 },
          ],
        },
      },
    });

    // 7. Extratos de Royalties (vinculados por userId!)
    const statements = [
      { releaseId: rel1.id, platform: "SPOTIFY", start: "2026-09-01", end: "2026-09-30", gross: 6400, net: 5800 },
      { releaseId: rel1.id, platform: "YOUTUBE_MUSIC", start: "2026-09-01", end: "2026-09-30", gross: 2200, net: 1980 },
      { releaseId: rel1.id, platform: "SPOTIFY", start: "2026-10-01", end: "2026-10-31", gross: 8900, net: 8100 },
      { releaseId: rel1.id, platform: "APPLE_MUSIC", start: "2026-10-01", end: "2026-10-31", gross: 1950, net: 1750 },
      { releaseId: rel2.id, platform: "SPOTIFY", start: "2026-11-01", end: "2026-11-30", gross: 5100, net: 4650 },
      { releaseId: rel2.id, platform: "TIKTOK", start: "2026-11-01", end: "2026-11-30", gross: 1450, net: 1300 },
    ];

    for (const s of statements) {
      const isRel1 = s.releaseId === rel1.id;
      const artistShare = isRel1 ? 50 : 45;
      const composerShare = isRel1 ? 20 : 25;
      const labelShare = 30;

      await prisma.royaltyStatement.create({
        data: {
          releaseId: s.releaseId,
          platform: s.platform,
          periodStart: new Date(`${s.start}T00:00:00Z`),
          periodEnd: new Date(`${s.end}T23:59:59Z`),
          currency: "BRL",
          grossAmount: s.gross,
          netAmount: s.net,
          status: "CREDITED",
          source: "Relatório Mensal das Plataformas",
          participants: {
            create: [
              {
                userId: artist.id,
                name: artist.name,
                role: "ARTIST",
                share: artistShare,
                amount: Number(((s.net * artistShare) / 100).toFixed(2)),
                status: "CREDITED",
              },
              {
                userId: composer.id,
                name: composer.name,
                role: "COMPOSER",
                share: composerShare,
                amount: Number(((s.net * composerShare) / 100).toFixed(2)),
                status: "CREDITED",
              },
              {
                name: "Tunix Records",
                role: "LABEL",
                share: labelShare,
                amount: Number(((s.net * labelShare) / 100).toFixed(2)),
                status: "CREDITED",
              },
            ],
          },
        },
      });
    }

    // 8. Valores de Liberação (combinados com artista e compositor)
    await prisma.clearance.createMany({
      data: [
        {
          title: "Liberação Exclusiva — Noite em Goiânia",
          releaseId: rel1.id,
          beneficiaryId: composer.id,
          type: "COMPOSICAO",
          amount: 5000.0,
          dueDate: new Date("2026-08-05T00:00:00Z"),
          paidAt: new Date("2026-08-04T15:30:00Z"),
          status: "PAGO",
          paymentRef: "PIX-E2E-20260804-8812",
          notes: "Cessão de exclusividade por 12 meses conforme contrato assinado.",
        },
        {
          title: "Liberação de Composição — Sinal Vermelho",
          releaseId: rel2.id,
          beneficiaryId: composer.id,
          type: "COMPOSICAO",
          amount: 3500.0,
          dueDate: new Date("2026-12-10T00:00:00Z"),
          status: "AGENDADO",
          notes: "Pagamento agendado via Pix após assinatura da guia de liberação.",
        },
        {
          title: "Adiantamento Fonográfico — Projeto DVD 2027",
          releaseId: rel1.id,
          beneficiaryId: artist.id,
          type: "ADIANTAMENTO",
          amount: 12000.0,
          dueDate: new Date("2026-12-20T00:00:00Z"),
          status: "APROVADO",
          notes: "Valor combinado com diretoria referente ao próximo ciclo de gravação.",
        },
      ],
    });

    // 9. Histórico de Repasses Internos realizados pela gravadora
    await prisma.payout.createMany({
      data: [
        {
          userId: artist.id,
          amount: 3900.0,
          category: "ROYALTIES",
          method: "PIX",
          pixKeyUsed: "123.456.789-00",
          referenceCode: "PIX-E2E-20261015-4410",
          paidAt: new Date("2026-10-15T14:20:00Z"),
          notes: "Repasse mensal de royalties — Competência Setembro/2026",
          registeredById: admin.id,
        },
        {
          userId: composer.id,
          amount: 5000.0,
          category: "LIBERACAO",
          method: "PIX",
          pixKeyUsed: "rafael.mendes@email.com",
          referenceCode: "PIX-E2E-20260804-8812",
          paidAt: new Date("2026-08-04T15:30:00Z"),
          notes: "Pagamento de liberação da obra Noite em Goiânia",
          registeredById: admin.id,
        },
        {
          userId: composer.id,
          amount: 1556.0,
          category: "ROYALTIES",
          method: "PIX",
          pixKeyUsed: "rafael.mendes@email.com",
          referenceCode: "PIX-E2E-20261015-4419",
          paidAt: new Date("2026-10-15T14:25:00Z"),
          notes: "Repasse mensal de royalties — Competência Setembro/2026",
          registeredById: admin.id,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
