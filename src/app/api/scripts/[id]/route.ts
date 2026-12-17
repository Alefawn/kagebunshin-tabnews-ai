import { podeCriarItem, podeEditarItem, podeExcluirItem } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

interface LinhaScript {
  id: string;
  unidade_id: string | null;
}

async function carregar(empresaId: string, id: string): Promise<LinhaScript | null> {
  const linhas = await query<LinhaScript>('SELECT id, unidade_id FROM scripts WHERE id = $1 AND empresa_id = $2', [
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
  if (!UUID.test(id)) return erro('Script inválido.', 400);

  const script = await carregar(membro.empresaId, id);
  if (!script) return erro('Script não encontrado.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarItem(membro.usuario, arvore, script.unidade_id)) {
    return erro('Sem permissão para editar este script.', 403);
  }

  const corpo = await lerJson(request);

  let unidadeId = script.unidade_id;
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
      return erro('Sem permissão para mover o script para esta unidade.', 403);
    }
  }

  const nome = corpo.nome === undefined ? null : texto(corpo.nome);
  if (nome !== null && !nome) return erro('Informe o nome do script.', 400);

  const linguagem = corpo.linguagem === undefined ? null : texto(corpo.linguagem);
  if (linguagem !== null && !linguagem) return erro('Informe a linguagem do script.', 400);

  await query(
    `UPDATE scripts
        SET nome = COALESCE($2, nome),
            linguagem = COALESCE($3, linguagem),
            descricao = COALESCE($4, descricao),
            codigo = COALESCE($5, codigo),
            unidade_id = $6,
            atualizado_em = now()
      WHERE id = $1`,
    [
      id,
      nome,
      linguagem,
      corpo.descricao === undefined ? null : texto(corpo.descricao),
      typeof corpo.codigo === 'string' ? corpo.codigo : null,
      unidadeId
    ]
  );

  return json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Script inválido.', 400);

  const script = await carregar(membro.empresaId, id);
  if (!script) return erro('Script não encontrado.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeExcluirItem(membro.usuario, arvore, script.unidade_id)) {
    return erro('Sem permissão para excluir este script.', 403);
  }

  await query('DELETE FROM scripts WHERE id = $1', [id]);
  return json({ ok: true });
}
