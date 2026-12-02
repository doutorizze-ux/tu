import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { loginUser } from "../actions/auth";
import { BrandMark } from "../components/shell-client";
import { getCurrentUser, getHomeRouteForUser } from "../lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect(getHomeRouteForUser(user));
  }

  const params = await searchParams;

  return (
    <div className="authPage">
      <section className="authBrandPanel">
        <BrandMark subtitle="RECORDS • BRASIL" />

        <div className="authBrandHero">
          <p className="authEyebrow">Label OS &amp; Portal de Titulares</p>
          <h1>Gestão fonográfica de alto padrão, transparência em cada repasse.</h1>
          <p>
            Plataforma oficial da Tunix Records para operação de catálogo, distribuição global e acompanhamento
            exclusivo de royalties e valores de liberação para artistas e compositores do nosso elenco.
          </p>
        </div>

        <div className="authPillars">
          <div className="authPillar">
            <strong>Operação Interna</strong>
            <span>Catálogo, ISRC/UPC e distribuição global integrada às plataformas.</span>
          </div>
          <div className="authPillar">
            <strong>Extratos Reais</strong>
            <span>Rateio automático por música, plataforma e período de competência.</span>
          </div>
          <div className="authPillar">
            <strong>Liberações &amp; Repasses</strong>
            <span>Controle completo de acordos, valores combinados e comprovantes.</span>
          </div>
        </div>
      </section>

      <section className="authFormPanel">
        <div className="authCard">
          <div style={{ marginBottom: 28 }}>
            <BrandMark subtitle="ACESSO RESTRITO" />
          </div>

          <div className="authCardHeader">
            <h2>Entrar na plataforma</h2>
            <p>Acesse com as credenciais fornecidas pelo escritório da gravadora.</p>
          </div>

          {params.erro ? (
            <div className="alert alertDanger">
              {params.erro === "credenciais"
                ? "E-mail ou senha inválidos. Verifique seus dados ou contate o escritório."
                : "Preencha e-mail e senha para entrar."}
            </div>
          ) : null}

          <form action={loginUser} className="formStack">
            <div className="field">
              <label htmlFor="email">E-mail corporativo ou do titular</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="nome@tunix.com.br"
                required
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Senha de acesso</label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btnPrimary btnBlock" style={{ marginTop: 6 }}>
              <Lock size={15} />
              Acessar sistema
            </button>
          </form>

          <p className="authFooterNote">
            Ambiente privado da <strong>Tunix Records</strong>. Não há cadastro público disponível — novos acessos
            para artistas, compositores e equipe são emitidos exclusivamente pela diretoria.
          </p>
        </div>
      </section>
    </div>
  );
}
