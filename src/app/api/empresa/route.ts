import { podeGerenciarEmpresa } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { exigirMembro, texto } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { safeColor } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;
  if (!podeGerenciarEmpresa(membro.usuario)) return erro('Sem permissão para gerenciar a empresa.', 403);

  const existentes = await query<{ id: string; cor: string }>('SELECT id, cor FROM empresas WHERE id = $1', [
    membro.empresaId
  ]);
  const empresa = existentes[0];
  if (!empresa) return erro('Empresa não encontrada.', 404);

  const corpo = await lerJson(request);
  const nome = corpo.nome === undefined ? null : texto(corpo.nome);
  if (nome !== null && !nome) return erro('Informe o nome da empresa.', 400);

  await query('UPDATE empresas SET nome = COALESCE($2, nome), descricao = COALESCE($3, descricao), cor = $4 WHERE id = $1', [
    membro.empresaId,
    nome,
    corpo.descricao === undefined ? null : texto(corpo.descricao),
    corpo.cor === undefined ? empresa.cor : safeColor(texto(corpo.cor), empresa.cor)
  ]);

  return json({ ok: true });
}
