import { podeCriarItem, podeEditarItem, podeExcluirItem } from '@/lib/permissoes';
import { query, transaction } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import type { Prioridade } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PRAZO = /^\d{4}-\d{2}-\d{2}$/;
const PRIORIDADES: Prioridade[] = ['baixa', 'media', 'alta', 'critica'];

interface LinhaMissao {
  id: string;
  unidade_id: string | null;
  coluna_id: string;
  ordem: number;
  prazo: string | null;
}

async function carregar(empresaId: string, id: string): Promise<LinhaMissao | null> {
  const linhas = await query<LinhaMissao>(
    `SELECT id, unidade_id, coluna_id, ordem, NULLIF(to_char(prazo, 'YYYY-MM-DD'), '') AS prazo
       FROM missoes WHERE id = $1 AND empresa_id = $2`,
    [id, empresaId]
  );
  return linhas[0] || null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Missão inválida.', 400);

  const missao = await carregar(membro.empresaId, id);
  if (!missao) return erro('Missão não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarItem(membro.usuario, arvore, missao.unidade_id)) {
    return erro('Sem permissão para editar esta missão.', 403);
  }

  const corpo = await lerJson(request);

  let unidadeId = missao.unidade_id;
  if (corpo.unidadeId !== undefined) {
    const unidadeInformada = texto(corpo.unidadeId);
    if (unidadeInformada) {
      if (!UUID.test(unidadeInformada)) return erro('Unidade inválida.', 400);
      const unidades = await query('SELECT id FROM unidades WHERE id = $1 AND empresa_id = $2', [
        unidadeInformada,
        membro.empresaId
      ]);
      if (!unidades.length) return erro('Unidade não encontrada.', 404);
      unidadeId = unidadeInformada;
    } else {
      unidadeId = null;
    }
    if (!podeCriarItem(membro.usuario, arvore, unidadeId)) {
      return erro('Sem permissão para mover a missão para esta unidade.', 403);
    }
  }

  const titulo = corpo.titulo === undefined ? null : texto(corpo.titulo);
  if (titulo !== null && !titulo) return erro('Informe o título da missão.', 400);

  let prioridade: string | null = null;
  if (corpo.prioridade !== undefined) {
    prioridade = texto(corpo.prioridade);
    if (!PRIORIDADES.includes(prioridade as Prioridade)) return erro('Prioridade inválida.', 400);
  }

  let prazo: string | null = null;
  if (corpo.prazo !== undefined) {
    prazo = texto(corpo.prazo);
    if (prazo && !PRAZO.test(prazo)) return erro('Prazo inválido.', 400);
  }

  let colunaId: string | null = null;
  if (corpo.colunaId !== undefined) {
    colunaId = texto(corpo.colunaId);
    if (!UUID.test(colunaId)) return erro('Coluna inválida.', 400);
    const colunas = await query('SELECT id FROM colunas WHERE id = $1 AND empresa_id = $2', [
      colunaId,
      membro.empresaId
    ]);
    if (!colunas.length) return erro('Coluna não encontrada.', 404);
  }

  let indice: number | null = null;
  if (corpo.index !== undefined) {
    indice = Number(corpo.index);
    if (!Number.isInteger(indice) || indice < 0) return erro('Posição inválida.', 400);
  }

  await transaction(async (client) => {
    await client.query(
      `UPDATE missoes
          SET titulo = COALESCE($2, titulo),
              descricao = COALESCE($3, descricao),
              prioridade = COALESCE($4, prioridade),
              responsavel = COALESCE($5, responsavel),
              prazo = $6,
              unidade_id = $7,
              atualizado_em = now()
        WHERE id = $1`,
      [
        id,
        titulo,
        corpo.descricao === undefined ? null : texto(corpo.descricao),
        prioridade,
        corpo.responsavel === undefined ? null : texto(corpo.responsavel),
        corpo.prazo === undefined ? missao.prazo : prazo || null,
        unidadeId
      ]
    );

    if (colunaId) {
      if (colunaId !== missao.coluna_id) {
        const origem = await client.query<{ id: string }>(
          'SELECT id FROM missoes WHERE coluna_id = $1 AND id <> $2 ORDER BY ordem, criado_em',
          [missao.coluna_id, id]
        );
        for (let posicao = 0; posicao < origem.rows.length; posicao += 1) {
          await client.query('UPDATE missoes SET ordem = $2 WHERE id = $1', [origem.rows[posicao].id, posicao]);
        }
      }
      const destino = await client.query<{ id: string }>(
        'SELECT id FROM missoes WHERE coluna_id = $1 AND id <> $2 ORDER BY ordem, criado_em',
        [colunaId, id]
      );
      const ids = destino.rows.map((linha) => linha.id);
      const posicao = indice === null ? ids.length : Math.max(0, Math.min(indice, ids.length));
      ids.splice(posicao, 0, id);
      for (let ordem = 0; ordem < ids.length; ordem += 1) {
        await client.query('UPDATE missoes SET coluna_id = $2, ordem = $3 WHERE id = $1', [ids[ordem], colunaId, ordem]);
      }
    }
  });

  return json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Missão inválida.', 400);

  const missao = await carregar(membro.empresaId, id);
  if (!missao) return erro('Missão não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeExcluirItem(membro.usuario, arvore, missao.unidade_id)) {
    return erro('Sem permissão para excluir esta missão.', 403);
  }

  await query('DELETE FROM missoes WHERE id = $1', [id]);
  return json({ ok: true });
}
