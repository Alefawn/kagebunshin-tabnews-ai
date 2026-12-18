import type { DadosPainel, Missao, Papel, Prioridade, Unidade, UnidadeCounts } from './types';

export const PRIORIDADES: Record<Prioridade, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  critica: 'Crítica'
};

export const PRIORIDADE_VALORES: Prioridade[] = ['baixa', 'media', 'alta', 'critica'];

export const LINGUAGENS = ['Bash', 'PowerShell', 'Python', 'SQL', 'Batch', 'Outro'];

export const PAPEIS: Record<Papel, string> = {
  admin: 'Admin',
  chefe: 'Chefe',
  lider: 'Líder',
  usuario: 'Usuário'
};

export const DESCRICAO_PAPEIS: Record<Papel, string> = {
  admin: 'Administra toda a empresa: estrutura, pessoas, papéis (inclusive outros admins) e configurações.',
  chefe: 'Comanda a própria unidade e todas as subordinadas: cria a estrutura abaixo dela, gerencia pessoas e itens.',
  lider: 'Lidera a própria squad: gerencia usuários e todos os itens da sua unidade e das subordinadas.',
  usuario: 'Cria e edita missões, wiki e scripts da própria unidade e enxerga as subordinadas.'
};

export const TIPOS_UNIDADE = [
  'Diretoria',
  'Departamento',
  'Gerência',
  'Divisão',
  'Coordenação',
  'Setor',
  'Seção',
  'Núcleo',
  'Equipe',
  'Time',
  'Squad',
  'Sala',
  'Filial',
  'Projeto'
];

export const ROTULO_GERAL = 'Toda a empresa';

export interface OpcaoUnidade {
  unidade: Unidade;
  nivel: number;
}

export function byOrdem(a: Missao, b: Missao): number {
  return (a.ordem || 0) - (b.ordem || 0);
}

export function contagemCartoes(total: number): string {
  return total + (total === 1 ? ' cartão' : ' cartões');
}

export function lastColumnId(dados: Pick<DadosPainel, 'colunas'>): string {
  return dados.colunas.length ? dados.colunas[dados.colunas.length - 1].id : '';
}

export function filhosDe(unidades: readonly Unidade[], paiId: string | null): Unidade[] {
  return unidades
    .filter((unidade) => unidade.paiId === paiId)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function opcoesUnidades(unidades: readonly Unidade[]): OpcaoUnidade[] {
  const resultado: OpcaoUnidade[] = [];
  const ids = new Set(unidades.map((unidade) => unidade.id));
  const vistos = new Set<string>();
  const visitar = (paiId: string | null, nivel: number) => {
    for (const unidade of filhosDe(unidades, paiId)) {
      if (vistos.has(unidade.id)) continue;
      vistos.add(unidade.id);
      resultado.push({ unidade, nivel });
      visitar(unidade.id, nivel + 1);
    }
  };
  visitar(null, 0);
  for (const unidade of unidades) {
    if (!vistos.has(unidade.id) && (!unidade.paiId || !ids.has(unidade.paiId))) {
      vistos.add(unidade.id);
      resultado.push({ unidade, nivel: 0 });
      visitar(unidade.id, 1);
    }
  }
  return resultado;
}

export function rotuloOpcao(opcao: OpcaoUnidade): string {
  return '\u00a0\u00a0\u00a0'.repeat(opcao.nivel) + (opcao.nivel ? '└ ' : '') + opcao.unidade.nome;
}

export function unidadeNome(dados: Pick<DadosPainel, 'unidades'>, id: string | null): string {
  if (!id) return ROTULO_GERAL;
  const unidade = dados.unidades.find((item) => item.id === id);
  return unidade ? unidade.nome : '';
}

export function caminhoUnidade(unidades: readonly Unidade[], id: string | null): Unidade[] {
  const porId = new Map(unidades.map((unidade) => [unidade.id, unidade]));
  const caminho: Unidade[] = [];
  const vistos = new Set<string>();
  let atual = id ? porId.get(id) : undefined;
  while (atual && !vistos.has(atual.id)) {
    caminho.unshift(atual);
    vistos.add(atual.id);
    atual = atual.paiId ? porId.get(atual.paiId) : undefined;
  }
  return caminho;
}

export function caminhoTexto(unidades: readonly Unidade[], id: string | null): string {
  if (!id) return ROTULO_GERAL;
  return caminhoUnidade(unidades, id)
    .map((unidade) => unidade.nome)
    .join(' › ');
}

export function tiposDisponiveis(unidades: readonly Unidade[]): string[] {
  const extras = unidades
    .map((unidade) => unidade.tipo)
    .filter((tipo) => tipo && !TIPOS_UNIDADE.includes(tipo));
  return [...TIPOS_UNIDADE, ...Array.from(new Set(extras)).sort((a, b) => a.localeCompare(b, 'pt-BR'))];
}

export function countsUnidade(
  dados: Pick<DadosPainel, 'missoes' | 'wiki' | 'scripts'>,
  ids: ReadonlySet<string>
): UnidadeCounts {
  return {
    missoes: dados.missoes.filter((item) => ids.has(item.unidadeId)).length,
    wiki: dados.wiki.filter((item) => ids.has(item.unidadeId)).length,
    scripts: dados.scripts.filter((item) => ids.has(item.unidadeId)).length
  };
}

export function reordenarMissao(dados: DadosPainel, id: string, colunaId: string, index: number): DadosPainel {
  const missao = dados.missoes.find((item) => item.id === id);
  if (!missao) return dados;
  const lista = dados.missoes.filter((item) => item.colunaId === colunaId && item.id !== id).sort(byOrdem);
  const posicao = Math.max(0, Math.min(index, lista.length));
  lista.splice(posicao, 0, { ...missao, colunaId });
  const ordens = new Map<string, number>();
  lista.forEach((item, pos) => ordens.set(item.id, pos));
  return {
    ...dados,
    missoes: dados.missoes.map((item) => {
      const ordem = ordens.get(item.id);
      if (ordem === undefined) return item;
      return { ...item, colunaId, ordem };
    })
  };
}
