import { podeGerenciarColunas } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { exigirMembro, texto } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { safeColor } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;
  if (!podeGerenciarColunas(membro.usuario)) return erro('Sem permissão para gerenciar colunas.', 403);

  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  if (!nome) return erro('Informe o nome da coluna.', 400);

  const proxima = await query<{ posicao: number }>(
    'SELECT COALESCE(max(posicao), -1) + 1 AS posicao FROM colunas WHERE empresa_id = $1',
    [membro.empresaId]
  );
  const criadas = await query<{ id: string }>(
    'INSERT INTO colunas (empresa_id, nome, cor, posicao) VALUES ($1, $2, $3, $4) RETURNING id',
    [membro.empresaId, nome, safeColor(texto(corpo.cor), '#64748b'), proxima[0].posicao]
  );

  return json({ id: criadas[0].id }, 201);
}
