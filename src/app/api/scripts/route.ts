import { podeCriarItem } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  if (!nome) return erro('Informe o nome do script.', 400);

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
    return erro('Sem permissão para criar scripts nesta unidade.', 403);
  }

  const criados = await query<{ id: string }>(
    `INSERT INTO scripts (empresa_id, unidade_id, nome, linguagem, descricao, codigo, criado_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      membro.empresaId,
      unidadeId,
      nome,
      texto(corpo.linguagem) || 'Outro',
      texto(corpo.descricao),
      typeof corpo.codigo === 'string' ? corpo.codigo : '',
      membro.usuario.id
    ]
  );

  return json({ id: criados[0].id }, 201);
}
