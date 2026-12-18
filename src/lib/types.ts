export type Tema = 'light' | 'dark' | 'system';

export type Prioridade = 'baixa' | 'media' | 'alta' | 'critica';

export type Papel = 'admin' | 'chefe' | 'lider' | 'usuario';

export interface Coluna {
  id: string;
  nome: string;
  cor: string;
}

export interface UnidadeCounts {
  missoes: number;
  wiki: number;
  scripts: number;
}

export interface Empresa {
  id: string;
  nome: string;
  descricao: string;
  cor: string;
  criadoEm: string;
}

export interface Unidade {
  id: string;
  paiId: string | null;
  nome: string;
  tipo: string;
  descricao: string;
  cor: string;
  criadoEm: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  papel: Papel;
  papeis: Papel[];
  unidadeId: string | null;
  cargo: string;
  ativo: boolean;
}

export interface UsuarioSessao {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  papeis: Papel[];
  empresaId: string | null;
  unidadeId: string | null;
  cargo: string;
  telefone: string;
  bio: string;
  temSenha: boolean;
  temGoogle: boolean;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  papeis: Papel[];
  unidadeId: string | null;
  cargo: string;
  telefone: string;
  bio: string;
  ativo: boolean;
  criadoEm: string;
}

export interface Missao {
  id: string;
  unidadeId: string;
  colunaId: string;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  responsavel: string;
  prazo: string;
  ordem: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface WikiPage {
  id: string;
  unidadeId: string;
  titulo: string;
  conteudo: string;
  atualizadoEm: string;
}

export interface Script {
  id: string;
  unidadeId: string;
  nome: string;
  linguagem: string;
  descricao: string;
  codigo: string;
  atualizadoEm: string;
}

export interface DadosPainel {
  usuario: UsuarioSessao;
  empresa: Empresa | null;
  unidades: Unidade[];
  pessoas: Pessoa[];
  colunas: Coluna[];
  missoes: Missao[];
  wiki: WikiPage[];
  scripts: Script[];
}
