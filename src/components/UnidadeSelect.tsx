'use client';

import { useMemo } from 'react';
import { useData } from '@/components/DataProvider';
import { opcoesUnidades, rotuloOpcao } from '@/lib/store';

export interface UnidadeSelectProps {
  value: string;
  onChange: (valor: string) => void;
  permitida?: (id: string) => boolean;
  opcaoVazia?: string;
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export default function UnidadeSelect({
  value,
  onChange,
  permitida,
  opcaoVazia,
  id,
  ariaLabel,
  disabled
}: UnidadeSelectProps) {
  const { dados } = useData();

  const opcoes = useMemo(() => {
    const todas = opcoesUnidades(dados.unidades);
    if (!permitida) return todas.map((opcao) => ({ ...opcao, habilitada: true }));
    const permitidos = new Set(todas.filter((opcao) => permitida(opcao.unidade.id)).map((opcao) => opcao.unidade.id));
    const pais = new Map(dados.unidades.map((unidade) => [unidade.id, unidade.paiId]));
    const ancestrais = new Set<string>();
    for (const opcao of todas) {
      if (!permitidos.has(opcao.unidade.id)) continue;
      let atual = pais.get(opcao.unidade.id) || null;
      while (atual && !ancestrais.has(atual)) {
        ancestrais.add(atual);
        atual = pais.get(atual) || null;
      }
    }
    return todas
      .filter((opcao) => permitidos.has(opcao.unidade.id) || ancestrais.has(opcao.unidade.id))
      .map((opcao) => ({ ...opcao, habilitada: permitidos.has(opcao.unidade.id) }));
  }, [dados.unidades, permitida]);

  return (
    <select
      className="select"
      id={id}
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    >
      {opcaoVazia === undefined ? null : <option value="">{opcaoVazia}</option>}
      {opcoes.map((opcao) => (
        <option value={opcao.unidade.id} key={opcao.unidade.id} disabled={!opcao.habilitada}>
          {rotuloOpcao(opcao)}
        </option>
      ))}
    </select>
  );
}
