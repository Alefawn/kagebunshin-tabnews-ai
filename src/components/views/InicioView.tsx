'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useData } from '@/components/DataProvider';
import { descendentes, podeCriarItem } from '@/lib/permissoes';
import { PAPEIS, PRIORIDADES, caminhoTexto, countsUnidade, filhosDe, lastColumnId } from '@/lib/store';
import { formatDate, safeColor, todayISO } from '@/lib/utils';
import { MissaoFormModal } from './MissoesView';

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="card stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-hint">{hint}</span>
    </div>
  );
}

export default function InicioView() {
  const { dados, usuario, arvore } = useData();
  const [missaoForm, setMissaoForm] = useState(false);

  const ultimaColuna = lastColumnId(dados);
  const abertas = dados.missoes.filter((missao) => missao.colunaId !== ultimaColuna).length;
  const concluidas = dados.missoes.filter((missao) => missao.colunaId === ultimaColuna).length;
  const hoje = todayISO();
  const atrasadas = dados.missoes.filter(
    (missao) => missao.prazo && missao.prazo < hoje && missao.colunaId !== ultimaColuna
  ).length;
  const podeCriarMissao =
    dados.unidades.some((unidade) => podeCriarItem(usuario, arvore, unidade.id)) ||
    podeCriarItem(usuario, arvore, null);

  const comPrazo = dados.missoes
    .filter((missao) => missao.prazo)
    .sort((a, b) => (a.prazo < b.prazo ? -1 : a.prazo > b.prazo ? 1 : 0))
    .slice(0, 6);

  const maximo = dados.colunas.reduce((max, coluna) => {
    const total = dados.missoes.filter((missao) => missao.colunaId === coluna.id).length;
    return Math.max(max, total);
  }, 0);

  const unidades = filhosDe(dados.unidades, usuario.unidadeId);

  const dataHoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Olá, {usuario.nome || 'usuário'}</h2>
          <p>
            {dataHoje} · {dados.empresa ? dados.empresa.nome : 'Gestão integrada'}
          </p>
          <div className="badges">
            <span className={'badge badge-' + usuario.papel}>{PAPEIS[usuario.papel]}</span>
            <span className="badge">{caminhoTexto(dados.unidades, usuario.unidadeId)}</span>
          </div>
        </div>
        <div className="page-actions">
          {podeCriarMissao ? (
            <button className="btn btn-primary" type="button" onClick={() => setMissaoForm(true)}>
              Nova missão
            </button>
          ) : null}
        </div>
      </div>
      {usuario.unidadeId ? null : (
        <div className="notice" role="status">
          <div>
            <strong>Sem unidade</strong>
            Sua conta ainda não está em uma unidade. Você enxerga os itens de toda a empresa; peça a um admin ou
            chefe para vincular você a uma unidade.
          </div>
        </div>
      )}
      <div className="grid grid-stats">
        <StatCard label="Missões abertas" value={abertas} hint="fora da última coluna" />
        <StatCard label="Missões concluídas" value={concluidas} hint="na última coluna" />
        <StatCard label="Missões atrasadas" value={atrasadas} hint="prazo vencido e em aberto" />
        <StatCard label="Páginas na wiki" value={dados.wiki.length} hint="documentação interna" />
        <StatCard label="Scripts" value={dados.scripts.length} hint="automações disponíveis" />
      </div>
      <div className="section-title">
        <h3>Estrutura</h3>
        <Link className="btn btn-sm btn-ghost" href="/estrutura">
          Ver estrutura
        </Link>
      </div>
      <div className="card list" id="inicio-estrutura">
        {unidades.length ? (
          unidades.map((unidade) => {
            const counts = countsUnidade(dados, descendentes(arvore, unidade.id));
            return (
              <div className="list-item" key={unidade.id}>
                <span className="dot" style={{ background: safeColor(unidade.cor) }} />
                <span className="grow">
                  <strong>{unidade.nome}</strong>
                  <small>{unidade.tipo}</small>
                </span>
                <span className="badge">{counts.missoes} missões</span>
                <span className="badge">{counts.wiki} wiki</span>
                <span className="badge">{counts.scripts} scripts</span>
              </div>
            );
          })
        ) : (
          <p className="empty">
            {usuario.unidadeId
              ? 'Sua unidade não tem subunidades.'
              : 'Nenhuma unidade de nível mais alto cadastrada.'}
          </p>
        )}
      </div>
      <div className="section-title">
        <h3>Missões por coluna</h3>
        <span>{dados.missoes.length} no total</span>
      </div>
      <div className="card bars">
        {dados.colunas.length ? (
          dados.colunas.map((coluna) => {
            const total = dados.missoes.filter((missao) => missao.colunaId === coluna.id).length;
            const largura = maximo ? Math.round((total / maximo) * 100) : 0;
            return (
              <div className="bar-row" key={coluna.id}>
                <span>{coluna.nome}</span>
                <span className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ width: largura + '%', background: safeColor(coluna.cor) }}
                  />
                </span>
                <span className="bar-count">{total}</span>
              </div>
            );
          })
        ) : (
          <p className="muted small">Nenhuma coluna cadastrada.</p>
        )}
      </div>
      <div className="section-title">
        <h3>Próximos prazos</h3>
        <span>ordenados por data</span>
      </div>
      <div className="card list">
        {comPrazo.length ? (
          comPrazo.map((missao) => {
            const atrasada = missao.prazo < hoje && missao.colunaId !== ultimaColuna;
            const unidadeMissao = dados.unidades.find((item) => item.id === missao.unidadeId);
            return (
              <div className="list-item" key={missao.id}>
                <span className="grow">
                  <strong>{missao.titulo}</strong>
                  <small>
                    {(unidadeMissao ? unidadeMissao.nome : 'Toda a empresa') +
                      ' · ' +
                      (PRIORIDADES[missao.prioridade] || 'Média')}
                  </small>
                </span>
                {atrasada ? <span className="badge badge-danger">Atrasada</span> : null}
                <span className={'small ' + (atrasada ? 'overdue' : 'muted')}>{formatDate(missao.prazo)}</span>
              </div>
            );
          })
        ) : (
          <p className="empty">Nenhuma missão com prazo definido.</p>
        )}
      </div>
      {missaoForm ? <MissaoFormModal missao={null} onClose={() => setMissaoForm(false)} /> : null}
    </>
  );
}
