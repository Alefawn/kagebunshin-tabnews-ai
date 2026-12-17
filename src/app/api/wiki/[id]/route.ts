import { podeCriarItem, podeEditarItem, podeExcluirItem } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

interface LinhaWiki {
  id: string;
  unidade_id: string | null;
}

async function carregar(empresaId: string, id: string): Promise<LinhaWiki | null> {
  const linhas = await query<LinhaWiki>('SELECT id, unidade_id FROM wiki WHERE id = $1 AND empresa_id = $2', [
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
  if (!UUID.test(id)) return erro('Página inválida.', 400);

  const pagina = await carregar(membro.empresaId, id);
  if (!pagina) return erro('Página não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarItem(membro.usuario, arvore, pagina.unidade_id)) {
    return erro('Sem permissão para editar esta página.', 403);
  }

  const corpo = await lerJson(request);

  let unidadeId = pagina.unidade_id;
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
      return erro('Sem permissão para mover a página para esta unidade.', 403);
    }
  }

  const titulo = corpo.titulo === undefined ? null : texto(corpo.titulo);
  if (titulo !== null && !titulo) return erro('Informe o título da página.', 400);

  await query(
    `UPDATE wiki
        SET titulo = COALESCE($2, titulo),
            conteudo = COALESCE($3, conteudo),
            unidade_id = $4,
            atualizado_em = now()
      WHERE id = $1`,
    [id, titulo, typeof corpo.conteudo === 'string' ? corpo.conteudo : null, unidadeId]
  );

  return json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Página inválida.', 400);

  const pagina = await carregar(membro.empresaId, id);
  if (!pagina) return erro('Página não encontrada.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeExcluirItem(membro.usuario, arvore, pagina.unidade_id)) {
    return erro('Sem permissão para excluir esta página.', 403);
  }

  await query('DELETE FROM wiki WHERE id = $1', [id]);
  return json({ ok: true });
}
