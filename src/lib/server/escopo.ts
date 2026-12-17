import { criarArvore, type ArvoreUnidades } from '@/lib/permissoes';
import type { UsuarioSessao } from '@/lib/types';
import { query } from './db';
import { erro, exigirUsuario } from './http';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

export interface Membro {
  usuario: UsuarioSessao;
  empresaId: string;
}

export async function exigirMembro(): Promise<Membro | Response> {
  const usuario = await exigirUsuario();
  if (usuario instanceof Response) return usuario;
  if (!usuario.empresaId) return erro('Crie ou entre em uma empresa para continuar.', 403);
  return { usuario, empresaId: usuario.empresaId };
}

export async function carregarArvore(empresaId: string): Promise<ArvoreUnidades> {
  const linhas = await query<{ id: string; pai_id: string | null }>(
    'SELECT id, pai_id FROM unidades WHERE empresa_id = $1',
    [empresaId]
  );
  return criarArvore(linhas.map((linha) => ({ id: linha.id, paiId: linha.pai_id })));
}

export async function unidadeDaEmpresa(empresaId: string, id: string): Promise<boolean> {
  const linhas = await query('SELECT id FROM unidades WHERE id = $1 AND empresa_id = $2', [id, empresaId]);
  return linhas.length > 0;
}

export async function adminsAtivosExceto(empresaId: string, usuarioId: string): Promise<number> {
  const linhas = await query<{ total: number }>(
    "SELECT count(*)::int AS total FROM usuarios WHERE empresa_id = $1 AND papel = 'admin' AND ativo = true AND id <> $2",
    [empresaId, usuarioId]
  );
  return linhas[0] ? linhas[0].total : 0;
}
