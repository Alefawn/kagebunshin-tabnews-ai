import { podeEditarUnidade, podeExcluirUnidade, podeMoverUnidade } from '@/lib/permissoes';
import { query, transaction } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, unidadeDaEmpresa, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { safeColor } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface LinhaUnidade {
  id: string;
  pai_id: string | null;
  cor: string;
}

async function carregar(empresaId: string, id: string): Promise<LinhaUnidade | null> {
  const linhas = await query<LinhaUnidade>('SELECT id, pai_id, cor FROM unidades WHERE id = $1 AND empresa_id = $2', [
    id,
    empresaId
  ]);
  return linhas[0] || null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Unidade inválida.', 400);

  const unidade = await carregar(membro.empresaId, id);
  if (!unidade) return erro('Unidade não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarUnidade(membro.usuario, arvore, id)) {
    return erro('Sem permissão para editar esta unidade.', 403);
  }

  const corpo = await lerJson(request);

  const nome = corpo.nome === undefined ? null : texto(corpo.nome);
  if (nome !== null && !nome) return erro('Informe o nome da unidade.', 400);
  if (nome !== null && nome.length > 120) return erro('O nome da unidade deve ter no máximo 120 caracteres.', 400);

  const tipo = corpo.tipo === undefined ? null : texto(corpo.tipo);
  if (tipo !== null && !tipo) return erro('Informe o tipo da unidade.', 400);
  if (tipo !== null && tipo.length > 40) return erro('O tipo da unidade deve ter no máximo 40 caracteres.', 400);

  let paiId = unidade.pai_id;
  if (corpo.paiId !== undefined) {
    const paiInformado = texto(corpo.paiId);
    let novoPaiId: string | null = null;
    if (paiInformado) {
      if (!UUID.test(paiInformado)) return erro('Unidade inválida.', 400);
      if (!(await unidadeDaEmpresa(membro.empresaId, paiInformado))) return erro('Unidade não encontrada.', 404);
      novoPaiId = paiInformado;
    }
    if (!podeMoverUnidade(membro.usuario, arvore, id, novoPaiId)) {
      return erro('Sem permissão para mover esta unidade.', 403);
    }
    paiId = novoPaiId;
  }

  await query(
    `UPDATE unidades
        SET nome = COALESCE($2, nome),
            tipo = COALESCE($3, tipo),
            descricao = COALESCE($4, descricao),
            cor = $5,
            pai_id = $6
      WHERE id = $1`,
    [
      id,
      nome,
      tipo,
      corpo.descricao === undefined ? null : texto(corpo.descricao),
      corpo.cor === undefined ? unidade.cor : safeColor(texto(corpo.cor), unidade.cor),
      paiId
    ]
  );

  return json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Unidade inválida.', 400);

  const unidade = await carregar(membro.empresaId, id);
  if (!unidade) return erro('Unidade não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeExcluirUnidade(membro.usuario, arvore, id)) {
    return erro('Sem permissão para excluir esta unidade.', 403);
  }

  const vinculos = await query<{ subunidades: number; pessoas: number }>(
    `SELECT (SELECT count(*)::int FROM unidades WHERE pai_id = $1) AS subunidades,
            (SELECT count(*)::int FROM usuarios WHERE unidade_id = $1) AS pessoas`,
    [id]
  );
  if (vinculos[0].subunidades > 0) return erro('Remova ou mova as subunidades antes.', 409);
  if (vinculos[0].pessoas > 0) return erro('Mova as pessoas desta unidade antes.', 409);

  const contagens = await transaction(async (client) => {
    const missoes = await client.query('UPDATE missoes SET unidade_id = $2 WHERE unidade_id = $1 AND empresa_id = $3', [
      id,
      unidade.pai_id,
      membro.empresaId
    ]);
    const wiki = await client.query('UPDATE wiki SET unidade_id = $2 WHERE unidade_id = $1 AND empresa_id = $3', [
      id,
      unidade.pai_id,
      membro.empresaId
    ]);
    const scripts = await client.query('UPDATE scripts SET unidade_id = $2 WHERE unidade_id = $1 AND empresa_id = $3', [
      id,
      unidade.pai_id,
      membro.empresaId
    ]);
    await client.query('DELETE FROM unidades WHERE id = $1', [id]);
    return { missoes: missoes.rowCount || 0, wiki: wiki.rowCount || 0, scripts: scripts.rowCount || 0 };
  });

  return json({ ok: true, ...contagens });
}
