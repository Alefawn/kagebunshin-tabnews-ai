import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import LandingCategorias from '@/components/LandingCategorias';
import Marca from '@/components/Marca';
import { usuarioAtualSeguro } from '@/lib/server/sessao';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Manager · Gestão integrada para todas as equipes' }
};

interface Recurso {
  titulo: string;
  texto: string;
  icone: ReactNode;
}

const RECURSOS: Recurso[] = [
  {
    titulo: 'Estrutura organizacional',
    texto: 'Monte a empresa em unidades e subunidades, sem limite de níveis, com cor, tipo e contagem de itens.',
    icone: (
      <>
        <path d="M12 3 3 8l9 5 9-5-9-5Z" />
        <path d="m3 13 9 5 9-5" />
      </>
    )
  },
  {
    titulo: 'Quadros Kanban',
    texto: 'Kanban com prioridade, prazo e responsável, colunas configuráveis e arrastar e soltar entre elas.',
    icone: (
      <>
        <rect x="3" y="4" width="5" height="16" rx="1.5" />
        <rect x="10" y="4" width="5" height="10" rx="1.5" />
        <rect x="17" y="4" width="4" height="13" rx="1.5" />
      </>
    )
  },
  {
    titulo: 'Wiki da equipe',
    texto: 'Processos, políticas e procedimentos com busca e markdown, sempre à mão para quem precisa.',
    icone: (
      <>
        <path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2Z" />
        <path d="M8 3v18" />
      </>
    )
  },
  {
    titulo: 'Scripts e automações',
    texto: 'Biblioteca de scripts por linguagem e unidade, com cópia do código em um clique.',
    icone: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="m7 9 3 3-3 3" />
        <path d="M13 15h4" />
      </>
    )
  },
  {
    titulo: 'Perfis e permissões',
    texto: 'Admin, Chefe, Líder e Usuário: cada papel enxerga e altera apenas o que lhe cabe.',
    icone: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0" />
        <path d="M16 5.5a3 3 0 0 1 0 5.5" />
        <path d="M18 20a6 6 0 0 0-3-5.2" />
      </>
    )
  },
  {
    titulo: 'Tema claro e escuro',
    texto: 'Interface responsiva que respeita a preferência do sistema e a escolha de cada pessoa.',
    icone: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
      </>
    )
  }
];

const PASSOS = [
  {
    nome: 'Admin',
    texto: 'Cria a estrutura da empresa, colunas e pessoas, e enxerga todas as unidades do painel.'
  },
  {
    nome: 'Chefe',
    texto: 'Cuida de uma unidade e das subordinadas: estrutura, itens e pessoas da própria equipe.'
  },
  {
    nome: 'Usuário',
    texto: 'Trabalha nos cartões, páginas e scripts da sua unidade.'
  }
];

interface CartaoMock {
  prioridade: 'alta' | 'media' | 'baixa';
  titulo: string;
  prazo: string;
  iniciais: string;
}

interface ColunaMock {
  nome: string;
  cartoes: CartaoMock[];
}

const MOCK_COLUNAS: ColunaMock[] = [
  {
    nome: 'A fazer',
    cartoes: [
      { prioridade: 'media', titulo: 'Atualizar wiki da equipe', prazo: '18 mar', iniciais: 'RM' }
    ]
  },
  {
    nome: 'Em andamento',
    cartoes: [
      { prioridade: 'alta', titulo: 'Campanha de lançamento', prazo: '20 mar', iniciais: 'JS' },
      { prioridade: 'baixa', titulo: 'Onboarding de novos colaboradores', prazo: '24 mar', iniciais: 'LP' }
    ]
  },
  {
    nome: 'Em revisão',
    cartoes: [{ prioridade: 'media', titulo: 'Fechamento do mês', prazo: '27 mar', iniciais: 'MF' }]
  },
  {
    nome: 'Concluído',
    cartoes: [{ prioridade: 'baixa', titulo: 'Entrega da versão 2.0', prazo: '05 mar', iniciais: 'AC' }]
  }
];

const ROTULOS_PRIORIDADE: Record<CartaoMock['prioridade'], string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa'
};

export default async function HomePage() {
  const logado = Boolean(await usuarioAtualSeguro());

  return (
    <div className="landing">
      <header className="landing-top">
        <Link className="landing-brand" href="/">
          <Marca />
        </Link>
        <nav className="landing-nav" aria-label="Seções da página">
          <a href="#solucoes">Soluções</a>
          <a href="#recursos">Recursos</a>
          <a href="#como-funciona">Como funciona</a>
        </nav>
        <div className="landing-top-actions">
          {logado ? (
            <Link className="btn btn-primary" href="/inicio">
              Ir para o painel
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost" href="/cadastro">
                Cadastrar-se
              </Link>
              <Link className="btn btn-primary" href="/login">
                Entrar
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero-bg" aria-hidden="true">
            <span className="landing-blob landing-blob-1" />
            <span className="landing-blob landing-blob-2" />
            <span className="landing-blob landing-blob-3" />
            <span className="landing-grid-bg" />
          </div>

          <div className="landing-hero-inner">
            <p className="landing-eyebrow">Gestão para todas as equipes</p>
            <h1>
              Conecte equipes, tarefas e projetos <span className="landing-grad">em um só lugar</span>
            </h1>
            <p className="landing-subtitle">
              Do planejamento à entrega: o Manager reúne quadros Kanban, documentação e automações com permissões
              por papel, para cada área da empresa cuidar do seu espaço.
            </p>
            <div className="landing-cta">
              {logado ? (
                <Link className="btn btn-primary landing-btn-animado" href="/inicio">
                  Ir para o painel
                </Link>
              ) : (
                <Link className="btn btn-primary landing-btn-animado" href="/login">
                  Entrar
                </Link>
              )}
              {logado ? null : (
                <Link className="btn btn-ghost" href="/cadastro">
                  Cadastrar-se
                </Link>
              )}
            </div>
          </div>

          <div className="landing-mockup" aria-hidden="true">
            <div className="landing-mockup-window">
              <div className="landing-mockup-bar">
                <span className="landing-mockup-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="landing-mockup-search">
                  <span />
                </span>
                <span className="landing-mockup-bar-avatar">AC</span>
              </div>
              <div className="landing-mockup-progress">
                <span />
              </div>
              <div className="landing-mockup-body">
                <div className="landing-mockup-side">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="landing-mockup-board">
                  {MOCK_COLUNAS.map((coluna, indice) => (
                    <div className="landing-mockup-col" key={coluna.nome}>
                      <span className="landing-mockup-col-head">{coluna.nome}</span>
                      <span className="landing-mockup-slot">
                        {indice === 0 ? (
                          <article className="landing-mockup-card landing-mockup-card-destaque">
                            <span className="landing-mockup-tag" data-prio="alta">
                              Alta
                            </span>
                            <strong>Revisar escopo do projeto</strong>
                            <span className="landing-mockup-card-foot">
                              <span className="landing-mockup-date">12 mar</span>
                              <span className="landing-mockup-avatar">AC</span>
                            </span>
                          </article>
                        ) : null}
                      </span>
                      {coluna.cartoes.map((cartao) => (
                        <article className="landing-mockup-card" key={cartao.titulo}>
                          <span className="landing-mockup-tag" data-prio={cartao.prioridade}>
                            {ROTULOS_PRIORIDADE[cartao.prioridade]}
                          </span>
                          <strong>{cartao.titulo}</strong>
                          <span className="landing-mockup-card-foot">
                            <span className="landing-mockup-date">{cartao.prazo}</span>
                            <span className="landing-mockup-avatar">{cartao.iniciais}</span>
                          </span>
                        </article>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="landing-mockup-toast">
                <span className="landing-mockup-toast-dot" />
                Cartão movido para Concluído
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section" id="solucoes" aria-labelledby="landing-solucoes">
          <div className="reveal">
            <h2 id="landing-solucoes">Feito para todas as equipes</h2>
            <p className="landing-lead">
              Cada área tem o seu jeito de trabalhar. Escolha o tipo de equipe e veja como o Manager se adapta à rotina
              dela.
            </p>
          </div>
          <LandingCategorias />
        </section>

        <section className="landing-section" id="recursos" aria-labelledby="landing-recursos">
          <div className="reveal">
            <h2 id="landing-recursos">Tudo o que sua equipe precisa</h2>
            <p className="landing-lead">
              Estrutura, cartões, documentação e permissões no mesmo painel, sem depender de ferramentas soltas.
            </p>
          </div>
          <div className="landing-recursos reveal">
            {RECURSOS.map((recurso) => (
              <article className="landing-recurso" key={recurso.titulo}>
                <span className="landing-recurso-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {recurso.icone}
                  </svg>
                </span>
                <h3>{recurso.titulo}</h3>
                <p>{recurso.texto}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section" id="como-funciona" aria-labelledby="landing-como-funciona">
          <div className="reveal">
            <h2 id="landing-como-funciona">Como funciona</h2>
            <p className="landing-lead">Três papéis, cada um com o seu alcance dentro do painel.</p>
          </div>
          <div className="landing-passos">
            {PASSOS.map((passo, indice) => (
              <article className="landing-passo reveal" key={passo.nome}>
                <span className="landing-passo-num">{indice + 1}</span>
                <div className="landing-passo-texto">
                  <h3>{passo.nome}</h3>
                  <p>{passo.texto}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-final">
          <div className="landing-final-inner reveal">
            <h2>Pronto para organizar sua empresa?</h2>
            <p>Crie a sua conta e comece pelas unidades que já existem na sua rotina.</p>
            <div className="landing-cta landing-cta-final">
              {logado ? (
                <Link className="btn btn-primary" href="/inicio">
                  Ir para o painel
                </Link>
              ) : (
                <>
                  <Link className="btn btn-primary" href="/login">
                    Entrar
                  </Link>
                  <Link className="btn btn-ghost" href="/cadastro">
                    Cadastrar-se
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-foot">
        <span>Manager · Gestão integrada</span>
        <span>Unidades, cartões, wiki e scripts.</span>
      </footer>
    </div>
  );
}
