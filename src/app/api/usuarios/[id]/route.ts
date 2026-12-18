import { normalizarPapeis, papelPrincipal, papeisAtribuiveis, podeEditarUsuario } from '@/lib/permissoes';
import { query } from '@/lib/server/db';
import { adminsAtivosExceto, carregarArvore, exigirMembro, texto, UUID } from '@/lib/server/escopo';
import { erro, json, lerJson, verificarOrigem } from '@/lib/server/http';
import { hashSenha } from '@/lib/server/senha';
import type { Papel } from '@/lib/types';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LinhaAlvo {
  id: string;
  papel: Papel;
  papeis: Papel[] | null;
  unidade_id: string | null;
  ativo: boolean;
}

async function carregar(empresaId: string, id: string): Promise<LinhaAlvo | null> {
  const linhas = await query<LinhaAlvo>(
    'SELECT id, papel, papeis, unidade_id, ativo FROM usuarios WHERE id = $1 AND empresa_id = $2',
    [id, empresaId]
  );
  return linhas[0] || null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Usuário inválido.', 400);

  const alvo = await carregar(membro.empresaId, id);
  if (!alvo) return erro('Usuário não encontrado.', 404);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarUsuario(membro.usuario, arvore, { id: alvo.id, papel: alvo.papel, unidadeId: alvo.unidade_id })) {
    return erro('Sem permissão para editar este usuário.', 403);
  }

  const corpo = await lerJson(request);

  const papeisAtuais = alvo.papeis && alvo.papeis.length ? alvo.papeis : [alvo.papel];
  const papeis = normalizarPapeis(
    corpo.papeis !== undefined ? corpo.papeis : corpo.papel !== undefined ? [texto(corpo.papel)] : papeisAtuais
  );
  if (!papeis.length) return erro('Escolha pelo menos um papel.', 400);
  const papelFinal = papelPrincipal(papeis);

  let unidadeId = alvo.unidade_id;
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
  }

  const atribuiveis = papeisAtribuiveis(membro.usuario, arvore, unidadeId);
  if (!papeis.every((valor) => atribuiveis.includes(valor))) {
    return erro('Papel não permitido.', 403);
  }

  const ativo = corpo.ativo === undefined ? alvo.ativo : Boolean(corpo.ativo);

  if (alvo.papel === 'admin' && (papelFinal !== 'admin' || !ativo)) {
    const outros = await adminsAtivosExceto(membro.empresaId, alvo.id);
    if (outros === 0) return erro('A empresa precisa de pelo menos um admin ativo.', 409);
  }

  const nome = corpo.nome === undefined ? null : texto(corpo.nome);
  if (nome !== null && !nome) return erro('Informe o nome.', 400);

  let email: string | null = null;
  if (corpo.email !== undefined) {
    email = texto(corpo.email).toLowerCase();
    if (!EMAIL.test(email)) return erro('Informe um e-mail válido.', 400);
    const existente = await query('SELECT id FROM usuarios WHERE lower(email) = $1 AND id <> $2', [email, id]);
    if (existente.length) return erro('Já existe um usuário com este e-mail.', 409);
  }

  let senhaHash: string | null = null;
  if (corpo.senha !== undefined && corpo.senha !== null && corpo.senha !== '') {
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
    if (senha.length < 8) return erro('A senha precisa ter pelo menos 8 caracteres.', 400);
    senhaHash = await hashSenha(senha);
  }

  await query(
    `UPDATE usuarios
        SET nome = COALESCE($2, nome),
            email = COALESCE($3, email),
            senha_hash = COALESCE($4, senha_hash),
            papel = $5,
            papeis = $11,
            unidade_id = $6,
            cargo = COALESCE($7, cargo),
            telefone = COALESCE($8, telefone),
            bio = COALESCE($9, bio),
            ativo = $10
      WHERE id = $1`,
    [
      id,
      nome,
      email,
      senhaHash,
      papelFinal,
      unidadeId,
      corpo.cargo === undefined ? null : texto(corpo.cargo),
      corpo.telefone === undefined ? null : texto(corpo.telefone),
      corpo.bio === undefined ? null : texto(corpo.bio),
      ativo,
      papeis
    ]
  );

  return json({ ok: true, papeis });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verificarOrigem(request)) return erro('Origem não permitida.', 403);
  const membro = await exigirMembro();
  if (membro instanceof Response) return membro;

  const { id } = await params;
  if (!UUID.test(id)) return erro('Usuário inválido.', 400);

  const alvo = await carregar(membro.empresaId, id);
  if (!alvo) return erro('Usuário não encontrado.', 404);
  if (alvo.id === membro.usuario.id) return erro('Você não pode excluir a própria conta.', 403);

  const arvore = await carregarArvore(membro.empresaId);
  if (!podeEditarUsuario(membro.usuario, arvore, { id: alvo.id, papel: alvo.papel, unidadeId: alvo.unidade_id })) {
    return erro('Sem permissão para excluir este usuário.', 403);
  }

  if (alvo.papel === 'admin') {
    const outros = await adminsAtivosExceto(membro.empresaId, alvo.id);
    if (outros === 0) return erro('A empresa precisa de pelo menos um admin ativo.', 409);
  }

  await query('DELETE FROM usuarios WHERE id = $1', [id]);
  return json({ ok: true });
}
