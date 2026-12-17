import type { PoolClient } from 'pg';
import { safeColor } from '@/lib/utils';

export const COLUNAS_PADRAO = [
  { nome: 'A fazer', cor: '#64748b' },
  { nome: 'Em andamento', cor: '#2563eb' },
  { nome: 'Em revisão', cor: '#a855f7' },
  { nome: 'Concluído', cor: '#16a34a' }
];

export async function criarEmpresa(
  client: PoolClient,
  dados: { nome: string; descricao?: string; cor?: string }
): Promise<string> {
  const criada = await client.query<{ id: string }>(
    'INSERT INTO empresas (nome, descricao, cor) VALUES ($1, $2, $3) RETURNING id',
    [dados.nome, dados.descricao || '', safeColor(dados.cor || '')]
  );
  const empresaId = criada.rows[0].id;
  for (let posicao = 0; posicao < COLUNAS_PADRAO.length; posicao += 1) {
    await client.query('INSERT INTO colunas (empresa_id, nome, cor, posicao) VALUES ($1, $2, $3, $4)', [
      empresaId,
      COLUNAS_PADRAO[posicao].nome,
      COLUNAS_PADRAO[posicao].cor,
      posicao
    ]);
  }
  return empresaId;
}
