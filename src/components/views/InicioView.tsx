'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useData } from '@/components/DataProvider';
import {
  descendentes,
  podeCriarItem,
  podeCriarUnidade,
  podeGerenciarEmpresa,
  podeGerenciarUsuarios
} from '@/lib/permissoes';
import { PAPEIS, caminhoTexto, contagemCartoes, countsUnidade, filhosDe, lastColumnId, unidadeNome } from '@/lib/store';
import { safeColor, todayISO } from '@/lib/utils';

const ICONES: Record<string, ReactNode> = {
  kanban: (
    <>
      <rect x="3" y="4" width="5" height="16" rx="1.5" />
      <rect x="9.5" y="4" width="5" height="10" rx="1.5" />
      <rect x="16" y="4" width="5" height="13" rx="1.5" />
    </>
  ),
  wiki: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" />
      <path d="M8 3v18" />
      <path d="M11.5 8h4" />
      <path d="M11.5 12h4" />
    </>
  ),
  script: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m7.5 9.5 2.5 2.5-2.5 2.5" />
      <path d="M12.5 15h4" />
    </>
  ),
  pessoa: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
      <path d="M16.5 5.2a3.2 3.2 0 0 1 0 5.6" />
      <path d="M18 14.9c1.6.7 2.6 2.2 2.6 4.1" />
    </>
  ),
  estrutura: (
    <>
      <rect x="9" y="2.5" width="6" height="5" rx="1.2" />
      <rect x="2.5" y="16.5" width="6" height="5" rx="1.2" />
      <rect x="15.5" y="16.5" width="6" height="5" rx="1.2" />
      <path d="M12 7.5v4" />
      <path d="M5.5 16.5V14h13v2.5" />
      <path d="M12 11.5V14" />
    </>
  ),
  perfil: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c0-3.4 3.1-5.8 7-5.8s7 2.4 7 5.8" />
    </>
  ),
  config: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" />
    </>
  ),
  concluido: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-4.9" />
    </>
  ),
  atrasado: (
    <>
      <path d="M12 3.5 21 20H3l9-16.5Z" />
      <path d="M12 9.5v4.5" />
      <path d="M12 17h.01" />
    </>
  ),
  calendario: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M8 3v4M16 3v4" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  seta: (
    <>
      <path d="M5 12h13" />
      <path d="m13 7 5 5-5 5" />
    </>
  )
};

function Icone({ nome }: { nome: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICONES[nome]}
    </svg>
  );
}

function tempoRelativo(iso: string): string {
  const instante = new Date(iso).getTime();
  if (!Number.isFinite(instante)) return '';
  const minutos = Math.floor((Date.now() - instante) / 60000);
  if (minutos < 1) return 'agora';
  if (minutos < 60) return 'há ' + minutos + ' min';
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return 'há ' + horas + ' h';
  const dias = Math.floor(horas / 24);
  if (dias === 1) return 'ontem';
  if (dias < 30) return 'há ' + dias + ' dias';
  const meses = Math.floor(dias / 30);
  if (meses < 12) return 'há ' + meses + (meses === 1 ? ' mês' : ' meses');
  const anos = Math.floor(meses / 12);
  return 'há ' + anos + (anos === 1 ? ' ano' : ' anos');
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function chipData(prazo: string): { dia: string; mes: string } {
  const partes = prazo.split('-');
  const mes = Number(partes[1]);
  return {
    dia: partes[2] || '',
    mes: mes >= 1 && mes <= 12 ? MESES[mes - 1] : ''
  };
}

function StatCard({ icone, label, valor, tom }: { icone: string; label: string; valor: number; tom?: string }) {
  return (
    <div className={'card inicio-stat' + (tom ? ' inicio-stat-' + tom : '')}>
      <span className="inicio-stat-icon">
        <Icone nome={icone} />
      </span>
      <span className="inicio-stat-valor">{valor}</span>
      <span className="inicio-stat-label">{label}</span>
    </div>
  );
}

function Secao({
  titulo,
  acao,
  atraso,
  children
}: {
  titulo: string;
  acao?: ReactNode;
  atraso: number;
  children: ReactNode;
}) {
  return (
    <section className="inicio-secao" style={{ animationDelay: atraso + 'ms' }}>
      <div className="section-title">
        <h3>{titulo}</h3>
        {acao}
      </div>
      {children}
    </section>
  );
}

export default function InicioView() {
  const { dados, usuario, arvore } = useData();

  const ultimaColuna = lastColumnId(dados);
  const hoje = todayISO();
  const abertos = dados.missoes.filter((missao) => missao.colunaId !== ultimaColuna).length;
  const concluidos = dados.missoes.filter((missao) => missao.colunaId === ultimaColuna).length;
  const atrasados = dados.missoes.filter(
    (missao) => missao.prazo && missao.prazo < hoje && missao.colunaId !== ultimaColuna
  ).length;

  const podeCriarCartao =
    dados.unidades.some((unidade) => podeCriarItem(usuario, arvore, unidade.id)) ||
    podeCriarItem(usuario, arvore, null);
  const podeCriarEstrutura =
    podeCriarUnidade(usuario, arvore, null) ||
    dados.unidades.some((unidade) => podeCriarUnidade(usuario, arvore, unidade.id));

  const atalhos: { href: string; titulo: string; descricao: string; icone: string }[] = [];
  if (podeCriarCartao) {
    atalhos.push({
      href: '/kanban?novo=1',
      titulo: 'Novo cartão',
      descricao: 'Abra um cartão no Kanban',
      icone: 'kanban'
    });
    atalhos.push({
      href: '/wiki?novo=1',
      titulo: 'Nova página',
      descricao: 'Documente um processo na wiki',
      icone: 'wiki'
    });
    atalhos.push({
      href: '/scripts?novo=1',
      titulo: 'Novo script',
      descricao: 'Guarde uma automação útil',
      icone: 'script'
    });
  }
  if (podeGerenciarUsuarios(usuario)) {
    atalhos.push({
      href: '/usuarios?novo=1',
      titulo: 'Nova pessoa',
      descricao: 'Adicione alguém à empresa',
      icone: 'pessoa'
    });
  }
  if (podeCriarEstrutura) {
    atalhos.push({
      href: '/estrutura?novo=1',
      titulo: 'Nova unidade',
      descricao: 'Crie um nó na estrutura',
      icone: 'estrutura'
    });
  }
  atalhos.push({ href: '/estrutura', titulo: 'Ver estrutura', descricao: 'Navegue pelo organograma', icone: 'estrutura' });
  atalhos.push({ href: '/perfil', titulo: 'Meu perfil', descricao: 'Atualize seus dados', icone: 'perfil' });
  if (podeGerenciarEmpresa(usuario)) {
    atalhos.push({
      href: '/configuracoes',
      titulo: 'Configurações',
      descricao: 'Empresa, tema e exportação',
      icone: 'config'
    });
  }

  const totalCartoes = dados.missoes.length;
  const distribuicao = dados.colunas.map((coluna) => {
    const total = dados.missoes.filter((missao) => missao.colunaId === coluna.id).length;
    return {
      coluna,
      total,
      percentual: totalCartoes ? Math.round((total / totalCartoes) * 100) : 0
    };
  });

  const comPrazo = dados.missoes
    .filter((missao) => missao.prazo)
    .sort((a, b) => (a.prazo < b.prazo ? -1 : a.prazo > b.prazo ? 1 : 0))
    .slice(0, 6);

  const atividade = [
    ...dados.missoes.map((missao) => ({
      id: 'cartao-' + missao.id,
      tipo: 'cartao',
      titulo: missao.titulo,
      unidadeId: missao.unidadeId,
      href: '/kanban',
      atualizadoEm: missao.atualizadoEm
    })),
    ...dados.wiki.map((pagina) => ({
      id: 'wiki-' + pagina.id,
      tipo: 'wiki',
      titulo: pagina.titulo,
      unidadeId: pagina.unidadeId,
      href: '/wiki',
      atualizadoEm: pagina.atualizadoEm
    })),
    ...dados.scripts.map((script) => ({
      id: 'script-' + script.id,
      tipo: 'script',
      titulo: script.nome,
      unidadeId: script.unidadeId,
      href: '/scripts',
      atualizadoEm: script.atualizadoEm
    }))
  ]
    .sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : a.atualizadoEm > b.atualizadoEm ? -1 : 0))
    .slice(0, 6);

  const minhaUnidade = dados.unidades.find((unidade) => unidade.id === usuario.unidadeId);
  const subunidades = filhosDe(dados.unidades, usuario.unidadeId);

  const dataHoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const primeiroNome = (usuario.nome || 'usuário').trim().split(/\s+/)[0];
  const papeisUsuario = usuario.papeis.length ? usuario.papeis : [usuario.papel];

  return (
    <>
      <section className="inicio-hero" style={{ animationDelay: '0ms' }}>
        <span className="inicio-hero-blob inicio-hero-blob-1" aria-hidden="true" />
        <span className="inicio-hero-blob inicio-hero-blob-2" aria-hidden="true" />
        <div className="inicio-hero-body">
          <p className="inicio-hero-data">{dataHoje}</p>
          <h2>Olá, {primeiroNome}</h2>
          <p className="inicio-hero-sub">
            {dados.empresa ? dados.empresa.nome : 'Gestão integrada'} ·{' '}
            {caminhoTexto(dados.unidades, usuario.unidadeId)}
          </p>
          <div className="inicio-hero-badges">
            {papeisUsuario.map((papel) => (
              <span className="inicio-hero-badge" key={papel}>
                {PAPEIS[papel]}
              </span>
            ))}
          </div>
        </div>
      </section>

      {usuario.unidadeId ? null : (
        <div className="notice" role="status">
          <div>
            <strong>Sem unidade</strong>
            Sua conta ainda não está em uma unidade. Você enxerga os itens de toda a empresa; peça a um admin ou
            chefe para vincular você a uma unidade.
          </div>
        </div>
      )}

      {atalhos.length ? (
        <Secao titulo="Atalhos rápidos" atraso={60}>
          <div className="inicio-atalhos">
            {atalhos.map((atalho) => (
              <Link className="inicio-atalho" href={atalho.href} key={atalho.href + atalho.titulo}>
                <span className="inicio-atalho-icon">
                  <Icone nome={atalho.icone} />
                </span>
                <span className="inicio-atalho-texto">
                  <strong>{atalho.titulo}</strong>
                  <small>{atalho.descricao}</small>
                </span>
              </Link>
            ))}
          </div>
        </Secao>
      ) : null}

      <div className="inicio-stats">
        <StatCard icone="kanban" label="Cartões abertos" valor={abertos} />
        <StatCard icone="concluido" label="Concluídos" valor={concluidos} />
        <StatCard icone="atrasado" label="Atrasados" valor={atrasados} tom={atrasados > 0 ? 'danger' : undefined} />
        <StatCard icone="wiki" label="Páginas na wiki" valor={dados.wiki.length} />
        <StatCard icone="script" label="Scripts" valor={dados.scripts.length} />
        <StatCard icone="pessoa" label="Pessoas" valor={dados.pessoas.length} />
      </div>

      <div className="inicio-grid">
        <div className="inicio-col">
          <Secao
            titulo="Distribuição no Kanban"
            atraso={120}
            acao={<span>{contagemCartoes(totalCartoes)} no total</span>}
          >
            <div className="card inicio-distribuicao">
              {totalCartoes ? (
                <>
                  <div className="inicio-barra" role="img" aria-label="Distribuição dos cartões por coluna">
                    {distribuicao.map((item) =>
                      item.total ? (
                        <span
                          className="inicio-barra-parte"
                          key={item.coluna.id}
                          style={{
                            width: (item.total / totalCartoes) * 100 + '%',
                            background: safeColor(item.coluna.cor)
                          }}
                        />
                      ) : null
                    )}
                  </div>
                  <ul className="inicio-legenda">
                    {distribuicao.map((item) => (
                      <li key={item.coluna.id}>
                        <span className="dot" style={{ background: safeColor(item.coluna.cor) }} />
                        <span className="inicio-legenda-nome">{item.coluna.nome}</span>
                        <span className="inicio-legenda-total">{item.total}</span>
                        <span className="inicio-legenda-pct">{item.percentual}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="inicio-vazio">
                  <span className="inicio-vazio-icon">
                    <Icone nome="kanban" />
                  </span>
                  <strong>Nenhum cartão no Kanban</strong>
                  <p>Distribua o trabalho entre as colunas para acompanhar o andamento.</p>
                  {podeCriarCartao ? (
                    <Link className="btn btn-primary btn-sm" href="/kanban?novo=1">
                      Criar primeiro cartão
                    </Link>
                  ) : null}
                </div>
              )}
            </div>
          </Secao>

          <Secao titulo="Próximos prazos" atraso={180} acao={<span>ordenados por data</span>}>
            <div className="card inicio-prazos">
              {comPrazo.length ? (
                comPrazo.map((missao) => {
                  const atrasado = missao.prazo < hoje && missao.colunaId !== ultimaColuna;
                  const chip = chipData(missao.prazo);
                  return (
                    <Link className="inicio-prazo" href="/kanban" key={missao.id}>
                      <span className={'inicio-prazo-chip' + (atrasado ? ' atrasado' : '')}>
                        <strong>{chip.dia}</strong>
                        <small>{chip.mes}</small>
                      </span>
                      <span className="inicio-prazo-texto">
                        <strong>{missao.titulo}</strong>
                        <small>{unidadeNome(dados, missao.unidadeId || null)}</small>
                      </span>
                      {atrasado ? <span className="badge badge-danger">Atrasado</span> : null}
                    </Link>
                  );
                })
              ) : (
                <div className="inicio-vazio inicio-vazio-compacto">
                  <span className="inicio-vazio-icon">
                    <Icone nome="calendario" />
                  </span>
                  <p>Nenhum cartão com prazo definido.</p>
                </div>
              )}
            </div>
          </Secao>
        </div>

        <div className="inicio-col">
          <Secao titulo="Atividade recente" atraso={240}>
            <div className="card inicio-atividade">
              {atividade.length ? (
                atividade.map((item) => (
                  <Link className="inicio-atividade-item" href={item.href} key={item.id}>
                    <span className="inicio-atividade-icon">
                      <Icone nome={item.tipo === 'cartao' ? 'kanban' : item.tipo === 'wiki' ? 'wiki' : 'script'} />
                    </span>
                    <span className="inicio-atividade-texto">
                      <strong>{item.titulo}</strong>
                      <small>{unidadeNome(dados, item.unidadeId || null)}</small>
                    </span>
                    <span className="inicio-atividade-tempo">{tempoRelativo(item.atualizadoEm)}</span>
                  </Link>
                ))
              ) : (
                <div className="inicio-vazio inicio-vazio-compacto">
                  <span className="inicio-vazio-icon">
                    <Icone nome="relogio" />
                  </span>
                  <p>Nada atualizado por aqui ainda.</p>
                </div>
              )}
            </div>
          </Secao>

          <Secao
            titulo="Minha estrutura"
            atraso={300}
            acao={
              <Link className="inicio-link" href="/estrutura">
                Ver estrutura
                <Icone nome="seta" />
              </Link>
            }
          >
            <div className="card inicio-estrutura">
              {minhaUnidade ? (
                <>
                  <div className="inicio-estrutura-atual">
                    <span className="dot" style={{ background: safeColor(minhaUnidade.cor) }} />
                    <span className="inicio-estrutura-nome">
                      <strong>{minhaUnidade.nome}</strong>
                      <small>{minhaUnidade.tipo}</small>
                    </span>
                    <span className="badge">{contagemCartoes(countsUnidade(dados, descendentes(arvore, minhaUnidade.id)).missoes)}</span>
                  </div>
                  {subunidades.length ? (
                    <div className="inicio-chips">
                      {subunidades.map((unidade) => {
                        const counts = countsUnidade(dados, descendentes(arvore, unidade.id));
                        return (
                          <span className="inicio-chip" key={unidade.id}>
                            <span className="dot" style={{ background: safeColor(unidade.cor) }} />
                            {unidade.nome}
                            <span className="inicio-chip-count">{counts.missoes}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="inicio-estrutura-vazio">Sua unidade não tem subunidades.</p>
                  )}
                </>
              ) : (
                <p className="inicio-estrutura-vazio">Sua conta ainda não está vinculada a uma unidade.</p>
              )}
            </div>
          </Secao>
        </div>
      </div>
    </>
  );
}
