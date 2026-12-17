'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

interface CartaoCategoria {
  tag: string;
  titulo: string;
}

interface ColunaCategoria {
  nome: string;
  cartoes: CartaoCategoria[];
}

interface Categoria {
  id: string;
  rotulo: string;
  cor: string;
  titulo: string;
  descricao: string;
  beneficios: string[];
  colunas: ColunaCategoria[];
}

const CATEGORIAS: Categoria[] = [
  {
    id: 'projetos',
    rotulo: 'Projetos',
    cor: '#2563eb',
    titulo: 'Projetos',
    descricao: 'Planeje entregas, acompanhe o sprint e mantenha o escopo documentado no mesmo lugar.',
    beneficios: [
      'Missões com prioridade, prazo e responsável em um kanban com arrastar e soltar.',
      'Unidades por frente de trabalho dentro da diretoria de projetos.',
      'Wiki com busca e markdown para registrar escopo e decisões.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [
          { tag: 'Planejamento', titulo: 'Planejar sprint' },
          { tag: 'Backlog', titulo: 'Refinar histórias' }
        ]
      },
      {
        nome: 'Em andamento',
        cartoes: [
          { tag: 'Escopo', titulo: 'Revisar escopo' },
          { tag: 'Risco', titulo: 'Mapear dependências' }
        ]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Release', titulo: 'Entrega da versão 2.0' }]
      }
    ]
  },
  {
    id: 'ti',
    rotulo: 'TI e Suporte',
    cor: '#0ea5e9',
    titulo: 'TI e Suporte',
    descricao: 'Organize chamados, rotinas de infraestrutura e procedimentos técnicos sem planilha paralela.',
    beneficios: [
      'Kanban de missões para chamados e rotinas, com prioridade e prazo.',
      'Wiki com procedimentos e políticas, com busca e markdown.',
      'Biblioteca de scripts para guardar automações por linguagem.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [
          { tag: 'Infra', titulo: 'Trocar switch do 2º andar' },
          { tag: 'Segurança', titulo: 'Atualizar antivírus' }
        ]
      },
      {
        nome: 'Em andamento',
        cartoes: [{ tag: 'Backup', titulo: 'Backup do servidor de arquivos' }]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Rede', titulo: 'Revisar VLANs do core' }]
      }
    ]
  },
  {
    id: 'marketing',
    rotulo: 'Marketing',
    cor: '#db2777',
    titulo: 'Marketing',
    descricao: 'Do briefing à publicação: campanhas, calendário editorial e materiais com prazo e responsável.',
    beneficios: [
      'Campanhas e calendário editorial em missões com prazo e responsável.',
      'Wiki com briefing e diretrizes, com busca e markdown.',
      'Scripts para padronizar rotinas de publicação.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [
          { tag: 'Campanha', titulo: 'Campanha de lançamento' },
          { tag: 'Conteúdo', titulo: 'Calendário editorial' }
        ]
      },
      {
        nome: 'Em andamento',
        cartoes: [{ tag: 'Vídeo', titulo: 'Briefing do vídeo' }]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Social', titulo: 'Aprovar posts da semana' }]
      }
    ]
  },
  {
    id: 'rh',
    rotulo: 'RH',
    cor: '#7c3aed',
    titulo: 'RH',
    descricao: 'Onboarding, avaliações e políticas com etapas claras e documentação acessível.',
    beneficios: [
      'Unidades e subunidades para separar recrutamento, cultura e folha.',
      'Missões com prazo e responsável para cada etapa do processo.',
      'Wiki com políticas e procedimentos, com busca e markdown.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [{ tag: 'Onboarding', titulo: 'Onboarding de novos colaboradores' }]
      },
      {
        nome: 'Em andamento',
        cartoes: [{ tag: 'Ciclo', titulo: 'Avaliação de desempenho' }]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Políticas', titulo: 'Atualizar política de férias' }]
      }
    ]
  },
  {
    id: 'operacoes',
    rotulo: 'Operações',
    cor: '#ea580c',
    titulo: 'Operações',
    descricao: 'Inventário, fornecedores e logística em quadros que refletem a rotina do dia a dia.',
    beneficios: [
      'Kanban de missões para inventário, fornecedores e logística.',
      'Papéis Admin, Chefe, Líder e Usuário para cada equipe ver só o seu espaço.',
      'Wiki com procedimentos operacionais, com busca e markdown.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [{ tag: 'Estoque', titulo: 'Inventário mensal' }]
      },
      {
        nome: 'Em andamento',
        cartoes: [{ tag: 'Fornecedores', titulo: 'Renovar contrato com fornecedor' }]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Logística', titulo: 'Planejar rota de entregas' }]
      }
    ]
  },
  {
    id: 'financeiro',
    rotulo: 'Financeiro',
    cor: '#059669',
    titulo: 'Financeiro',
    descricao: 'Fechamento, conciliação e orçamento com prazos visíveis e histórico documentado.',
    beneficios: [
      'Missões com prazo para fechamento, conciliação e orçamento.',
      'Unidades por rotina dentro da diretoria financeira.',
      'Perfis Admin, Chefe, Líder e Usuário com permissões por papel.'
    ],
    colunas: [
      {
        nome: 'A fazer',
        cartoes: [{ tag: 'Fechamento', titulo: 'Fechamento do mês' }]
      },
      {
        nome: 'Em andamento',
        cartoes: [{ tag: 'Conciliação', titulo: 'Conciliação bancária' }]
      },
      {
        nome: 'Concluído',
        cartoes: [{ tag: 'Orçamento', titulo: 'Orçamento 2027' }]
      }
    ]
  }
];

export default function LandingCategorias() {
  const [ativo, setAtivo] = useState(0);
  const abas = useRef<Array<HTMLButtonElement | null>>([]);
  const categoria = CATEGORIAS[ativo];

  const focar = (indice: number) => {
    const total = CATEGORIAS.length;
    const proximo = (indice + total) % total;
    setAtivo(proximo);
    abas.current[proximo]?.focus();
  };

  const aoTeclar = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      focar(indice + 1);
      return;
    }
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      focar(indice - 1);
      return;
    }
    if (evento.key === 'Home') {
      evento.preventDefault();
      focar(0);
      return;
    }
    if (evento.key === 'End') {
      evento.preventDefault();
      focar(CATEGORIAS.length - 1);
    }
  };

  return (
    <div className="landing-categorias">
      <div className="landing-tabs" role="tablist" aria-label="Soluções por tipo de equipe">
        {CATEGORIAS.map((item, indice) => (
          <button
            key={item.id}
            ref={(elemento) => {
              abas.current[indice] = elemento;
            }}
            className="landing-tab"
            type="button"
            role="tab"
            id={'landing-tab-' + item.id}
            aria-selected={indice === ativo}
            aria-controls={'landing-panel-' + item.id}
            tabIndex={indice === ativo ? 0 : -1}
            onClick={() => setAtivo(indice)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      <div
        className="landing-panel"
        key={categoria.id}
        role="tabpanel"
        id={'landing-panel-' + categoria.id}
        aria-labelledby={'landing-tab-' + categoria.id}
        tabIndex={0}
        style={{ ['--cat' as string]: categoria.cor } as CSSProperties}
      >
        <div className="landing-panel-texto">
          <h3>{categoria.titulo}</h3>
          <p>{categoria.descricao}</p>
          <ul className="landing-panel-lista">
            {categoria.beneficios.map((beneficio) => (
              <li key={beneficio}>{beneficio}</li>
            ))}
          </ul>
        </div>

        <div className="landing-mini" aria-hidden="true">
          {categoria.colunas.map((coluna) => (
            <div className="landing-mini-col" key={coluna.nome}>
              <span className="landing-mini-head">{coluna.nome}</span>
              {coluna.cartoes.map((cartao) => (
                <article className="landing-mini-card" key={cartao.titulo}>
                  <span className="landing-mini-tag">{cartao.tag}</span>
                  <strong>{cartao.titulo}</strong>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
