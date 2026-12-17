import { podeCriarItem } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import type { Prioridade } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PRAZO = /^\d{4}-\d{2}-\d{2}$/;
const PRIORIDADES: Prioridade[] = ['baixa', 'media', 'alta', 'critica'];

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const corpo = await lerJson(request);
  const titulo = texto(corpo.titulo);
  if (!titulo) return erro('Informe o título da missão.', 400);

  const colunaId = texto(corpo.colunaId);
  if (!UUID.test(colunaId)) return erro('Coluna inválida.', 400);
  const colunas = await query('SELECT id FROM colunas WHERE id = $1 AND empresa_id = $2', [colunaId, membro.empresaId]);
  if (!colunas.length) return erro('Coluna não encontrada.', 404);

  let unidadeId: string | null = null;
  const unidadeInformada = texto(corpo.unidadeId);
  if (unidadeInformada) {
    if (!UUID.test(unidadeInformada)) return erro('Unidade inválida.', 400);
    const unidades = await query('SELECT id FROM unidades WHERE id = $1 AND empresa_id = $2', [
      unidadeInformada,
      membro.empresaId
    ]);
    if (!unidades.length) return erro('Unidade não encontrada.', 404);
    unidadeId = unidadeInformada;
  }

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeCriarItem(membro.usuario, arvore, unidadeId)) {
    return erro('Sem permissão para criar missões nesta unidade.', 403);
  }

  const prioridade = texto(corpo.prioridade) || 'media';
  if (!PRIORIDADES.includes(prioridade as Prioridade)) return erro('Prioridade inválida.', 400);

  const prazo = texto(corpo.prazo);
  if (prazo && !PRAZO.test(prazo)) return erro('Prazo inválido.', 400);

  const proxima = await query<{ ordem: number }>(
    'SELECT COALESCE(max(ordem), -1) + 1 AS ordem FROM missoes WHERE coluna_id = $1',
    [colunaId]
  );

  const criadas = await query<{ id: string }>(
    `INSERT INTO missoes (empresa_id, unidade_id, coluna_id, titulo, descricao, prioridade, responsavel, prazo, ordem, criado_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      membro.empresaId,
      unidadeId,
      colunaId,
      titulo,
      texto(corpo.descricao),
      prioridade,
      texto(corpo.responsavel),
      prazo || null,
      proxima[0].ordem,
      membro.usuario.id
    ]
  );

  return json({ id: criadas[0].id }, 201);
}
