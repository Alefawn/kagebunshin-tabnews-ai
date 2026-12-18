import { criarArvore, podeVerItem } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { exigirUsuario, json } from '@/lib/server/http';
import type { Coluna, DadosPainel, Empresa, Missao, Papel, Pessoa, Prioridade, Script, Unidade, WikiPage } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface LinhaEmpresa {
  id: string;
  nome: string;
  descricao: string;
  cor: string;
  criado_em: Date;
}

interface LinhaUnidade {
  id: string;
  pai_id: string | null;
  nome: string;
  tipo: string;
  descricao: string;
  cor: string;
  criado_em: Date;
}

interface LinhaPessoa {
  id: string;
  nome: string;
  papel: Pessoa['papel'];
  papeis: Papel[] | null;
  unidade_id: string | null;
  cargo: string;
  ativo: boolean;
}

interface LinhaColuna {
  id: string;
  nome: string;
  cor: string;
}

interface LinhaMissao {
  id: string;
  unidade_id: string | null;
  coluna_id: string;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  responsavel: string;
  prazo: string;
  ordem: number;
  criado_em: Date;
  atualizado_em: Date;
}

interface LinhaWiki {
  id: string;
  unidade_id: string | null;
  titulo: string;
  conteudo: string;
  atualizado_em: Date;
}

interface LinhaScript {
  id: string;
  unidade_id: string | null;
  nome: string;
  linguagem: string;
  descricao: string;
  codigo: string;
  atualizado_em: Date;
}

export async function GET() {
  const usuario = await exigirUsuario();
  if (usuario instanceof Response) return usuario;

  const empresaId = usuario.empresaId;
  if (!empresaId) {
    const vazio: DadosPainel = {
      usuario,
      empresa: null,
      unidades: [],
      pessoas: [],
      colunas: [],
      missoes: [],
      wiki: [],
      scripts: []
    };
    return json(vazio);
  }

  const [empresas, unidades, pessoas, colunas, missoes, wiki, scripts] = await Promise.all([
    query<LinhaEmpresa>('SELECT id, nome, descricao, cor, criado_em FROM empresas WHERE id = $1', [empresaId]),
    query<LinhaUnidade>(
      'SELECT id, pai_id, nome, tipo, descricao, cor, criado_em FROM unidades WHERE empresa_id = $1 ORDER BY nome',
      [empresaId]
    ),
    query<LinhaPessoa>(
      'SELECT id, nome, papel, papeis, unidade_id, cargo, ativo FROM usuarios WHERE empresa_id = $1 ORDER BY nome',
      [empresaId]
    ),
    query<LinhaColuna>('SELECT id, nome, cor FROM colunas WHERE empresa_id = $1 ORDER BY posicao, nome', [empresaId]),
    query<LinhaMissao>(
      `SELECT id, unidade_id, coluna_id, titulo, descricao, prioridade, responsavel,
              COALESCE(to_char(prazo, 'YYYY-MM-DD'), '') AS prazo, ordem, criado_em, atualizado_em
         FROM missoes WHERE empresa_id = $1 ORDER BY coluna_id, ordem, criado_em`,
      [empresaId]
    ),
    query<LinhaWiki>(
      'SELECT id, unidade_id, titulo, conteudo, atualizado_em FROM wiki WHERE empresa_id = $1 ORDER BY atualizado_em DESC',
      [empresaId]
    ),
    query<LinhaScript>(
      `SELECT id, unidade_id, nome, linguagem, descricao, codigo, atualizado_em
         FROM scripts WHERE empresa_id = $1 ORDER BY nome`,
      [empresaId]
    )
  ]);

  const arvore = criarArvore(unidades.map((linha) => ({ id: linha.id, paiId: linha.pai_id })));
  const empresa = empresas[0];

  const dados: DadosPainel = {
    usuario,
    empresa: empresa
      ? {
          id: empresa.id,
          nome: empresa.nome,
          descricao: empresa.descricao,
          cor: empresa.cor,
          criadoEm: empresa.criado_em.toISOString()
        }
      : null,
    unidades: unidades.map(
      (linha): Unidade => ({
        id: linha.id,
        paiId: linha.pai_id,
        nome: linha.nome,
        tipo: linha.tipo,
        descricao: linha.descricao,
        cor: linha.cor,
        criadoEm: linha.criado_em.toISOString()
      })
    ),
    pessoas: pessoas.map(
      (linha): Pessoa => ({
        id: linha.id,
        nome: linha.nome,
        papel: linha.papel,
        papeis: linha.papeis && linha.papeis.length ? linha.papeis : [linha.papel],
        unidadeId: linha.unidade_id,
        cargo: linha.cargo,
        ativo: linha.ativo
      })
    ),
    colunas: colunas.map((linha): Coluna => ({ id: linha.id, nome: linha.nome, cor: linha.cor })),
    missoes: missoes
      .filter((linha) => podeVerItem(usuario, arvore, linha.unidade_id))
      .map(
        (linha): Missao => ({
          id: linha.id,
          unidadeId: linha.unidade_id || '',
          colunaId: linha.coluna_id,
          titulo: linha.titulo,
          descricao: linha.descricao,
          prioridade: linha.prioridade,
          responsavel: linha.responsavel,
          prazo: linha.prazo,
          ordem: linha.ordem,
          criadoEm: linha.criado_em.toISOString(),
          atualizadoEm: linha.atualizado_em.toISOString()
        })
      ),
    wiki: wiki
      .filter((linha) => podeVerItem(usuario, arvore, linha.unidade_id))
      .map(
        (linha): WikiPage => ({
          id: linha.id,
          unidadeId: linha.unidade_id || '',
          titulo: linha.titulo,
          conteudo: linha.conteudo,
          atualizadoEm: linha.atualizado_em.toISOString()
        })
      ),
    scripts: scripts
      .filter((linha) => podeVerItem(usuario, arvore, linha.unidade_id))
      .map(
        (linha): Script => ({
          id: linha.id,
          unidadeId: linha.unidade_id || '',
          nome: linha.nome,
          linguagem: linha.linguagem,
          descricao: linha.descricao,
          codigo: linha.codigo,
          atualizadoEm: linha.atualizado_em.toISOString()
        })
      )
  };

  return json(dados);
}
