import { podeCriarUnidade } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, unidadeDaEmpresa, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { safeColor } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  if (!nome) return erro('Informe o nome da unidade.', 400);
  if (nome.length > 120) return erro('O nome da unidade deve ter no máximo 120 caracteres.', 400);

  const tipo = texto(corpo.tipo);
  if (!tipo) return erro('Informe o tipo da unidade.', 400);
  if (tipo.length > 40) return erro('O tipo da unidade deve ter no máximo 40 caracteres.', 400);

  let paiId: string | null = null;
  const paiInformado = texto(corpo.paiId);
  if (paiInformado) {
    if (!UUID.test(paiInformado)) return erro('Unidade inválida.', 400);
    if (!(await unidadeDaEmpresa(membro.empresaId, paiInformado))) return erro('Unidade não encontrada.', 404);
    paiId = paiInformado;
  }

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeCriarUnidade(membro.usuario, arvore, paiId)) {
    return erro('Sem permissão para criar unidades aqui.', 403);
  }

  const criadas = await query<{ id: string }>(
    'INSERT INTO unidades (empresa_id, pai_id, nome, tipo, descricao, cor) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [membro.empresaId, paiId, nome, tipo, texto(corpo.descricao), safeColor(texto(corpo.cor))]
  );

  return json({ id: criadas[0].id }, 201);
}
