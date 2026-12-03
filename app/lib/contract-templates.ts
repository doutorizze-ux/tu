import "server-only";

import { prisma } from "./prisma";

export const CONTRACT_VARIABLES_HELP = [
  "{{GRAVADORA_RAZAO}}",
  "{{GRAVADORA_SELO}}",
  "{{GRAVADORA_CNPJ}}",
  "{{TITULAR_NOME}}",
  "{{TITULAR_CIVIL}}",
  "{{TITULAR_CPF}}",
  "{{TITULAR_EMAIL}}",
  "{{TITULAR_CIDADE}}",
  "{{TITULAR_PIX}}",
  "{{OBRA_TITULO}}",
  "{{VALOR}}",
  "{{PERCENTUAL_TITULAR}}",
  "{{PERCENTUAL_GRAVADORA}}",
  "{{PRAZO}}",
  "{{DATA_ATUAL}}",
];

const DEFAULT_TEMPLATES = [
  {
    name: "Contrato de Gestão Fonográfica e Distribuição (Artista)",
    category: "ARTISTA",
    description:
      "Modelo padrão brasileiro para contratação artística, distribuição digital e divisão de royalties.",
    isDefault: true,
    body: `CONTRATO PARTICULAR DE GESTÃO FONOGRÁFICA, DISTRIBUIÇÃO DIGITAL E PARTICIPAÇÃO EM ROYALTIES

Pelo presente instrumento particular, de um lado:

CONTRATANTE (GRAVADORA): {{GRAVADORA_RAZAO}}, selo fonográfico {{GRAVADORA_SELO}}, inscrita no CNPJ sob o nº {{GRAVADORA_CNPJ}}, com endereço eletrônico {{GRAVADORA_EMAIL}}, doravante denominada simplesmente GRAVADORA;

E, de outro lado:

CONTRATADO (ARTISTA): {{TITULAR_CIVIL}}, conhecido artisticamente como {{TITULAR_NOME}}, inscrito no CPF/CNPJ sob o nº {{TITULAR_CPF}}, residente em {{TITULAR_CIDADE}}, e-mail {{TITULAR_EMAIL}}, doravante denominado simplesmente ARTISTA;

As partes acima qualificadas celebram o presente Contrato, regido pela Lei nº 9.610/98 (Lei de Direitos Autorais) e demais normas aplicáveis, mediante as seguintes cláusulas e condições:

CLÁUSULA 1ª — DO OBJETO
O presente contrato tem por objeto a gestão fonográfica, distribuição digital mundial e administração de receitas decorrentes da exploração comercial da obra/projeto "{{OBRA_TITULO}}" nas plataformas de streaming e demais meios digitais.

CLÁUSULA 2ª — DA REMUNERAÇÃO E DIVISÃO DE ROYALTIES (SPLITS)
Sobre a receita líquida efetivamente recebida pela GRAVADORA das plataformas digitais referente aos fonogramas objeto deste instrumento, fica pactuada a seguinte divisão:
a) {{PERCENTUAL_TITULAR}}% (por cento) caberá ao ARTISTA;
b) {{PERCENTUAL_GRAVADORA}}% (por cento) caberá à GRAVADORA, a título de administração, distribuição e gestão fonográfica.

Parágrafo único: Eventual valor de liberação/adiantamento combinado no importe de {{VALOR}} será quitado pela GRAVADORA via transferência para a chave Pix {{TITULAR_PIX}}.

CLÁUSULA 3ª — DA TRANSPARÊNCIA E PRESTAÇÃO DE CONTAS
O ARTISTA terá acesso exclusivo ao Portal do Titular da {{GRAVADORA_SELO}}, onde poderá consultar em tempo real seus extratos de royalties, valores de liberação e comprovantes de repasse efetuados pela GRAVADORA.

CLÁUSULA 4ª — DO PRAZO E TERRITÓRIO
O presente instrumento vigorará pelo prazo de {{PRAZO}}, com abrangência territorial mundial, podendo ser renovado mediante acordo entre as partes.

CLÁUSULA 5ª — DAS DECLARAÇÕES E GARANTIAS
O ARTISTA declara ser legítimo titular ou possuir autorização expressa sobre os direitos envolvidos nos fonogramas entregues à GRAVADORA, responsabilizando-se por eventuais reivindicações de terceiros.

CLÁUSULA 6ª — DO FORO
Fica eleito o foro da comarca da sede da GRAVADORA para dirimir quaisquer dúvidas oriundas deste contrato, com renúncia expressa a qualquer outro.

E, por estarem justas e contratadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor e forma.

Local e data: {{DATA_ATUAL}}.`,
  },
  {
    name: "Termo de Liberação e Cessão de Obra Musical (Compositor)",
    category: "COMPOSITOR",
    description:
      "Termo oficial de liberação autoral para gravação, lançamento e pagamento de valor combinado ao compositor.",
    isDefault: true,
    body: `TERMO DE LIBERAÇÃO DE OBRA MUSICAL E AUTORIZAÇÃO DE GRAVAÇÃO

Pelo presente Termo de Liberação, de um lado:

GRAVADORA / PRODUTORA FONOGRÁFICA: {{GRAVADORA_RAZAO}} ({{GRAVADORA_SELO}}), inscrita no CNPJ sob o nº {{GRAVADORA_CNPJ}};

E, de outro lado:

AUTOR / COMPOSITOR: {{TITULAR_CIVIL}} ({{TITULAR_NOME}}), inscrito no CPF/CNPJ sob o nº {{TITULAR_CPF}}, residente em {{TITULAR_CIDADE}}, e-mail {{TITULAR_EMAIL}};

Têm entre si justo e acertado o seguinte:

CLÁUSULA 1ª — DA LIBERAÇÃO DA OBRA
O COMPOSITOR autoriza e libera expressamente, em favor da GRAVADORA, a fixação, gravação, reprodução, sincronização e distribuição digital mundial da obra musical intitulada "{{OBRA_TITULO}}".

CLÁUSULA 2ª — DO VALOR DE LIBERAÇÃO E FORMA DE PAGAMENTO
Pela liberação ora concedida, a GRAVADORA pagará ao COMPOSITOR o valor total combinado de {{VALOR}}, mediante transferência Pix para a chave {{TITULAR_PIX}}, com comprovante disponibilizado no Portal do Titular.

CLÁUSULA 3ª — DOS DIREITOS AUTORAIS E ROYALTIES
Fica garantida ao COMPOSITOR a participação de {{PERCENTUAL_TITULAR}}% sobre os rendimentos digitais pactuados para a obra, além dos direitos de execução pública arrecadados junto ao ECAD na forma da lei.

CLÁUSULA 4ª — DA EXCLUSIVIDADE E PRAZO
A presente liberação observará o prazo de {{PRAZO}}, contado a partir da assinatura deste termo, garantindo-se à GRAVADORA a exploração comercial do fonograma resultante.

CLÁUSULA 5ª — DA TITULARIDADE
O COMPOSITOR declara que a obra é de sua autoria original e encontra-se livre de quaisquer ônus ou impedimentos que inviabilizem sua gravação e distribuição.

Local e data: {{DATA_ATUAL}}.`,
  },
  {
    name: "Contrato de Participação Especial (Feat / Artista Convidado)",
    category: "PARTICIPACAO",
    description:
      "Autorização de uso de voz, imagem e participação em fonograma para convidados (feat).",
    isDefault: true,
    body: `CONTRATO DE PARTICIPAÇÃO ESPECIAL EM FONOGRAMA E AUTORIZAÇÃO DE IMAGEM E VOZ

GRAVADORA: {{GRAVADORA_RAZAO}} ({{GRAVADORA_SELO}}), CNPJ nº {{GRAVADORA_CNPJ}}.
ARTISTA CONVIDADO: {{TITULAR_CIVIL}} ({{TITULAR_NOME}}), CPF/CNPJ nº {{TITULAR_CPF}}, {{TITULAR_CIDADE}}, e-mail {{TITULAR_EMAIL}}.

CLÁUSULA 1ª — DO OBJETO
O ARTISTA CONVIDADO autoriza sua participação artística especial na gravação do fonograma "{{OBRA_TITULO}}", incluindo a captação e utilização de sua voz, nome artístico e imagem para fins de divulgação e distribuição digital mundial pela GRAVADORA.

CLÁUSULA 2ª — DA PARTICIPAÇÃO E PAGAMENTO
Fica estabelecida a participação de {{PERCENTUAL_TITULAR}}% sobre as receitas líquidas digitais do fonograma (restando {{PERCENTUAL_GRAVADORA}}% à GRAVADORA/titulares principais) e eventual cachê/liberação no valor de {{VALOR}}, pagável via Pix {{TITULAR_PIX}}.

CLÁUSULA 3ª — DA VIGÊNCIA
O presente instrumento possui vigência de {{PRAZO}}, com validade em território mundial.

Local e data: {{DATA_ATUAL}}.`,
  },
];

export async function ensureDefaultContractTemplates() {
  const count = await prisma.contractTemplate.count();
  if (count > 0) return;

  for (const tpl of DEFAULT_TEMPLATES) {
    await prisma.contractTemplate.create({ data: tpl });
  }
}

export function renderContractVariables(
  body: string,
  vars: Record<string, string>
): string {
  let result = body;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}
