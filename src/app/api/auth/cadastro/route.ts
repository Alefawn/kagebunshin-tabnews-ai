import { query, transaction } from '@/lib/server/db';
import { criarEmpresa } from '@/lib/server/empresa';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { hashSenha } from '@/lib/server/senha';
import { criarSessao } from '@/lib/server/sessao';

export const dynamic = 'force-dynamic';

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  const email = texto(corpo.email).toLowerCase();
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  const nomeEmpresa = texto(corpo.empresa);

  if (!nome) return erro('Informe o nome.', 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro('Informe um e-mail válido.', 400);
  if (senha.length < 8) return erro('A senha precisa ter pelo menos 8 caracteres.', 400);
  if (!nomeEmpresa) return erro('Informe o nome da empresa.', 400);

  const existente = await query('SELECT id FROM usuarios WHERE lower(email) = $1', [email]);
  if (existente.length) return erro('Já existe uma conta com este e-mail.', 409);

  const usuarioId = await transaction(async (client) => {
    const empresaId = await criarEmpresa(client, { nome: nomeEmpresa });
    const criados = await client.query<{ id: string }>(
      "INSERT INTO usuarios (nome, email, senha_hash, papel, papeis, empresa_id, ativo) VALUES ($1, $2, $3, 'admin', ARRAY['admin'], $4, true) RETURNING id",
      [nome, email, await hashSenha(senha), empresaId]
    );
    return criados.rows[0].id;
  });

  await criarSessao(usuarioId);
  return json({ ok: true }, 201);
}
