import type { Papel, UsuarioSessao } from './types';

export type ArvoreUnidades = ReadonlyMap<string, string | null>;

export interface AlvoUsuario {
  id: string;
  papel: Papel;
  unidadeId: string | null;
}

export const NIVEL_PAPEL: Record<Papel, number> = {
  usuario: 1,
  lider: 2,
  chefe: 3,
  admin: 4
};

export const TODOS_PAPEIS: Papel[] = ['admin', 'chefe', 'lider', 'usuario'];

export function normalizarPapeis(lista: unknown): Papel[] {
  if (!Array.isArray(lista)) return [];
  const conjunto = new Set<Papel>();
  for (const item of lista) {
    if (typeof item === 'string' && (TODOS_PAPEIS as string[]).includes(item)) conjunto.add(item as Papel);
  }
  const ordenados = TODOS_PAPEIS.filter((papel) => conjunto.has(papel));
  if (ordenados.length > 1) return ordenados.filter((papel) => papel !== 'usuario');
  return ordenados;
}

export function papelPrincipal(papeis: readonly Papel[]): Papel {
  let principal: Papel = 'usuario';
  for (const papel of papeis) {
    if (NIVEL_PAPEL[papel] > NIVEL_PAPEL[principal]) principal = papel;
  }
  return principal;
}

export function criarArvore(unidades: readonly { id: string; paiId: string | null }[]): ArvoreUnidades {
  return new Map(unidades.map((unidade) => [unidade.id, unidade.paiId]));
}

export function ancestrais(arvore: ArvoreUnidades, id: string): string[] {
  const lista: string[] = [];
  const vistos = new Set<string>([id]);
  let atual = arvore.get(id) ?? null;
  while (atual && !vistos.has(atual)) {
    lista.push(atual);
    vistos.add(atual);
    atual = arvore.get(atual) ?? null;
  }
  return lista;
}

export function estaNaSubarvore(arvore: ArvoreUnidades, raizId: string, id: string): boolean {
  if (!arvore.has(raizId) || !arvore.has(id)) return false;
  if (raizId === id) return true;
  return ancestrais(arvore, id).includes(raizId);
}

export function descendentes(arvore: ArvoreUnidades, raizId: string): Set<string> {
  const resultado = new Set<string>();
  for (const id of arvore.keys()) {
    if (estaNaSubarvore(arvore, raizId, id)) resultado.add(id);
  }
  return resultado;
}

export function temEmpresa(usuario: UsuarioSessao): boolean {
  return Boolean(usuario.empresaId);
}

export function ehAdmin(usuario: UsuarioSessao): boolean {
  return usuario.papel === 'admin' && temEmpresa(usuario);
}

function naMinhaSubarvore(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string | null): boolean {
  if (!usuario.unidadeId || !unidadeId) return false;
  return estaNaSubarvore(arvore, usuario.unidadeId, unidadeId);
}

export function podeGerenciarEmpresa(usuario: UsuarioSessao): boolean {
  return ehAdmin(usuario);
}

export function podeGerenciarColunas(usuario: UsuarioSessao): boolean {
  return ehAdmin(usuario);
}

export function podeVerItem(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string | null): boolean {
  if (!temEmpresa(usuario)) return false;
  if (ehAdmin(usuario)) return true;
  if (!unidadeId) return true;
  return naMinhaSubarvore(usuario, arvore, unidadeId);
}

export function podeCriarUnidade(usuario: UsuarioSessao, arvore: ArvoreUnidades, paiId: string | null): boolean {
  if (ehAdmin(usuario)) return paiId === null || arvore.has(paiId);
  if (usuario.papel !== 'chefe') return false;
  return naMinhaSubarvore(usuario, arvore, paiId);
}

export function podeEditarUnidade(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string): boolean {
  if (ehAdmin(usuario)) return arvore.has(unidadeId);
  if (usuario.papel !== 'chefe') return false;
  return naMinhaSubarvore(usuario, arvore, unidadeId);
}

export function podeExcluirUnidade(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string): boolean {
  if (ehAdmin(usuario)) return arvore.has(unidadeId);
  if (usuario.papel !== 'chefe' || unidadeId === usuario.unidadeId) return false;
  return naMinhaSubarvore(usuario, arvore, unidadeId);
}

export function podeMoverUnidade(
  usuario: UsuarioSessao,
  arvore: ArvoreUnidades,
  unidadeId: string,
  novoPaiId: string | null
): boolean {
  if (!arvore.has(unidadeId)) return false;
  if (novoPaiId !== null && (!arvore.has(novoPaiId) || estaNaSubarvore(arvore, unidadeId, novoPaiId))) return false;
  if (ehAdmin(usuario)) return true;
  if (usuario.papel !== 'chefe' || unidadeId === usuario.unidadeId) return false;
  return naMinhaSubarvore(usuario, arvore, unidadeId) && naMinhaSubarvore(usuario, arvore, novoPaiId);
}

export function podeCriarItem(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string | null): boolean {
  if (ehAdmin(usuario)) return unidadeId === null || arvore.has(unidadeId);
  if (!temEmpresa(usuario) || !unidadeId) return false;
  if (usuario.papel === 'usuario') return usuario.unidadeId === unidadeId && arvore.has(unidadeId);
  return naMinhaSubarvore(usuario, arvore, unidadeId);
}

export function podeEditarItem(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string | null): boolean {
  return podeCriarItem(usuario, arvore, unidadeId);
}

export function podeExcluirItem(usuario: UsuarioSessao, arvore: ArvoreUnidades, unidadeId: string | null): boolean {
  if (ehAdmin(usuario)) return true;
  if (usuario.papel !== 'chefe' && usuario.papel !== 'lider') return false;
  return naMinhaSubarvore(usuario, arvore, unidadeId);
}

export function podeGerenciarUsuarios(usuario: UsuarioSessao): boolean {
  if (ehAdmin(usuario)) return true;
  return temEmpresa(usuario) && Boolean(usuario.unidadeId) && (usuario.papel === 'chefe' || usuario.papel === 'lider');
}

export function podeEditarUsuario(usuario: UsuarioSessao, arvore: ArvoreUnidades, alvo: AlvoUsuario): boolean {
  if (ehAdmin(usuario)) return true;
  if (!podeGerenciarUsuarios(usuario) || alvo.id === usuario.id || alvo.papel === 'admin') return false;
  if (!alvo.unidadeId) return alvo.papel === 'usuario';
  if (!naMinhaSubarvore(usuario, arvore, alvo.unidadeId)) return false;
  if (usuario.papel === 'lider') return alvo.papel === 'usuario';
  if (alvo.unidadeId === usuario.unidadeId) return NIVEL_PAPEL[alvo.papel] < NIVEL_PAPEL.chefe;
  return true;
}

export function papeisAtribuiveis(
  usuario: UsuarioSessao,
  arvore: ArvoreUnidades,
  unidadeDestinoId: string | null
): Papel[] {
  if (ehAdmin(usuario)) {
    if (unidadeDestinoId !== null && !arvore.has(unidadeDestinoId)) return [];
    return [...TODOS_PAPEIS];
  }
  if (!podeGerenciarUsuarios(usuario) || !naMinhaSubarvore(usuario, arvore, unidadeDestinoId)) return [];
  if (usuario.papel === 'lider') return ['usuario'];
  if (unidadeDestinoId === usuario.unidadeId) return ['lider', 'usuario'];
  return ['chefe', 'lider', 'usuario'];
}
