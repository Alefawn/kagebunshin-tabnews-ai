import { transaction } from '@/lib/server/db';
import { criarEmpresa } from '@/lib/server/empresa';
import { texto } from '@/lib/server/escopo';
import { erro, exigirUsuario, json, lerJson, verificarOrigem } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const usuario = await exigirUsuario();
  if (usuario instanceof Response) return usuario;
  if (usuario.empresaId) return erro('Você já pertence a uma empresa.', 409);

  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  if (!nome) return erro('Informe o nome da empresa.', 400);

  const id = await transaction(async (client) => {
    const empresaId = await criarEmpresa(client, {
      nome,
      descricao: texto(corpo.descricao),
      cor: texto(corpo.cor)
    });
    await client.query(
      "UPDATE usuarios SET empresa_id = $2, unidade_id = NULL, papel = 'admin', papeis = ARRAY['admin'] WHERE id = $1",
      [usuario.id, empresaId]
    );
    return empresaId;
  });

  return json({ id }, 201);
}
