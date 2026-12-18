import {
  estaNaSubarvore,
  ehAdmin,
  normalizarPapeis,
  papelPrincipal,
  papeisAtribuiveis,
  podeGerenciarUsuarios
} from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { hashSenha } from '@/lib/server/senha';
import type { Papel, Usuario } from '@/lib/types';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LinhaUsuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  papeis: Papel[] | null;
  unidade_id: string | null;
  cargo: string;
  telefone: string;
  bio: string;
  ativo: boolean;
  criado_em: Date;
}

const CAMPOS = 'id, nome, email, papel, papeis, unidade_id, cargo, telefone, bio, ativo, criado_em';

function mapear(linha: LinhaUsuario): Usuario {
  return {
    id: linha.id,
    nome: linha.nome,
    email: linha.email,
    papel: linha.papel,
    papeis: linha.papeis && linha.papeis.length ? linha.papeis : [linha.papel],
    unidadeId: linha.unidade_id,
    cargo: linha.cargo,
    telefone: linha.telefone,
    bio: linha.bio,
    ativo: linha.ativo,
    criadoEm: linha.criado_em.toISOString()
  };
}

export async function GET() {
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;
  if (!podeGerenciarUsuarios(membro.usuario)) return erro('Sem permissão para listar usuários.', 403);

  const linhas = await query<LinhaUsuario>(
    'SELECT ' + CAMPOS + ' FROM usuarios WHERE empresa_id = $1 ORDER BY nome',
    [membro.empresaId]
  );

  if (ehAdmin(membro.usuario)) return json(linhas.map(mapear));

  const arvore = await carregarArvore(membro.empresaId);
  const raiz = membro.usuario.unidadeId;
  const visiveis = linhas.filter(
    (linha) => !linha.unidade_id || (raiz !== null && estaNaSubarvore(arvore, raiz, linha.unidade_id))
  );

  return json(visiveis.map(mapear));
}

export async function POST(request: Request) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;
  if (!podeGerenciarUsuarios(membro.usuario)) return erro('Sem permissão para criar usuários.', 403);

  const corpo = await lerJson(request);
  const nome = texto(corpo.nome);
  const email = texto(corpo.email).toLowerCase();

  if (!nome) return erro('Informe o nome.', 400);
  if (!EMAIL.test(email)) return erro('Informe um e-mail válido.', 400);

  const papeis = normalizarPapeis(
    corpo.papeis !== undefined ? corpo.papeis : corpo.papel !== undefined ? [texto(corpo.papel)] : ['usuario']
  );
  if (!papeis.length) return erro('Escolha pelo menos um papel.', 400);
  const papel = papelPrincipal(papeis);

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
  const atribuiveis = papeisAtribuiveis(membro.usuario, arvore, unidadeId);
  if (!papeis.every((valor) => atribuiveis.includes(valor))) {
    return erro('Papel não permitido.', 403);
  }

  const existente = await query<{ id: string; empresa_id: string | null }>(
    'SELECT id, empresa_id FROM usuarios WHERE lower(email) = $1',
    [email]
  );
  if (existente.length) {
    if (existente[0].empresa_id) return erro('Já existe um usuário com este e-mail.', 409);
    await query(
      'UPDATE usuarios SET empresa_id = $2, unidade_id = $3, papel = $4, papeis = $5, cargo = $6 WHERE id = $1',
      [existente[0].id, membro.empresaId, unidadeId, papel, papeis, texto(corpo.cargo)]
    );
    return json({ id: existente[0].id, vinculado: true, papeis });
  }

  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (senha.length < 8) return erro('A senha precisa ter pelo menos 8 caracteres.', 400);

  const criados = await query<{ id: string }>(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, papeis, empresa_id, unidade_id, cargo, telefone, bio, ativo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      nome,
      email,
      await hashSenha(senha),
      papel,
      papeis,
      membro.empresaId,
      unidadeId,
      texto(corpo.cargo),
      texto(corpo.telefone),
      texto(corpo.bio),
      corpo.ativo === undefined ? true : Boolean(corpo.ativo)
    ]
  );

  return json({ id: criados[0].id, vinculado: false, papeis }, 201);
}
