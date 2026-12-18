'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useData } from '@/components/DataProvider';
import { Modal, useUI } from '@/components/UIProvider';
import UnidadeSelect from '@/components/UnidadeSelect';
import {
  ancestrais,
  descendentes,
  podeCriarUnidade,
  podeEditarUnidade,
  podeExcluirUnidade,
  podeGerenciarEmpresa,
  podeMoverUnidade
} from '@/lib/permissoes';
import { PAPEIS, ROTULO_GERAL, caminhoTexto, contagemCartoes, countsUnidade, filhosDe, tiposDisponiveis } from '@/lib/store';
import type { Unidade } from '@/lib/types';
import { initials, mensagemErro, safeColor } from '@/lib/utils';

const OUTRO = 'Outro...';

function EmpresaFormModal({ onClose }: { onClose: () => void }) {
  const { dados, updateEmpresa } = useData();
  const { toast } = useUI();
  const empresa = dados.empresa;
  const [nome, setNome] = useState(empresa ? empresa.nome : '');
  const [descricao, setDescricao] = useState(empresa ? empresa.descricao : '');
  const [cor, setCor] = useState(safeColor(empresa ? empresa.cor : '#2563eb'));
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const valorNome = nome.trim();
    if (!valorNome) {
      toast('Informe o nome da empresa.', 'error');
      return;
    }
    setSalvando(true);
    try {
      await updateEmpresa({ nome: valorNome, descricao: descricao.trim(), cor });
      toast('Empresa atualizada.');
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title="Editar empresa"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={salvar} disabled={salvando}>
            Salvar
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-2">
          <label htmlFor="empresa-nome">Nome *</label>
          <input
            className="input"
            id="empresa-nome"
            type="text"
            maxLength={120}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
          />
        </div>
        <div className="field span-2">
          <label htmlFor="empresa-descricao">Descrição</label>
          <textarea
            className="textarea"
            id="empresa-descricao"
            maxLength={240}
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Resumo da empresa"
          />
        </div>
        <div className="field">
          <label htmlFor="empresa-cor">Cor</label>
          <input
            className="color-input"
            id="empresa-cor"
            type="color"
            value={cor}
            onChange={(event) => setCor(event.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

function UnidadeFormModal({
  unidade,
  paiId,
  onClose
}: {
  unidade?: Unidade | null;
  paiId?: string | null;
  onClose: () => void;
}) {
  const { dados, usuario, arvore, addUnidade, updateUnidade } = useData();
  const { toast } = useUI();
  const edicao = Boolean(unidade);
  const tipos = tiposDisponiveis(dados.unidades);
  const [tipo, setTipo] = useState(unidade ? unidade.tipo : tipos[0] || OUTRO);
  const [tipoOutro, setTipoOutro] = useState('');
  const [nome, setNome] = useState(unidade ? unidade.nome : '');
  const [superior, setSuperior] = useState(unidade ? unidade.paiId || '' : paiId || '');
  const [descricao, setDescricao] = useState(unidade ? unidade.descricao : '');
  const [cor, setCor] = useState(safeColor(unidade ? unidade.cor : '#2563eb'));
  const [salvando, setSalvando] = useState(false);

  const permitida = (id: string) =>
    unidade ? podeMoverUnidade(usuario, arvore, unidade.id, id) : podeCriarUnidade(usuario, arvore, id);
  const permiteRaiz = unidade
    ? podeMoverUnidade(usuario, arvore, unidade.id, null)
    : podeCriarUnidade(usuario, arvore, null);

  const salvar = async () => {
    const valorNome = nome.trim();
    if (!valorNome) {
      toast('Informe o nome da unidade.', 'error');
      return;
    }
    const valorTipo = (tipo === OUTRO ? tipoOutro : tipo).trim();
    if (!valorTipo) {
      toast('Informe o tipo da unidade.', 'error');
      return;
    }
    setSalvando(true);
    try {
      if (unidade) {
        const patch: { nome: string; tipo: string; descricao: string; cor: string; paiId?: string | null } = {
          nome: valorNome,
          tipo: valorTipo,
          descricao: descricao.trim(),
          cor
        };
        if ((unidade.paiId || '') !== superior) patch.paiId = superior || null;
        await updateUnidade(unidade.id, patch);
        toast('Unidade atualizada.');
      } else {
        await addUnidade({
          paiId: superior || null,
          nome: valorNome,
          tipo: valorTipo,
          descricao: descricao.trim(),
          cor
        });
        toast('Unidade criada.');
      }
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title={edicao ? 'Editar unidade' : 'Nova unidade'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={salvar} disabled={salvando}>
            Salvar
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor="unidade-tipo">Tipo *</label>
          <select
            className="select"
            id="unidade-tipo"
            value={tipo}
            onChange={(event) => setTipo(event.target.value)}
          >
            {tipos.map((valor) => (
              <option value={valor} key={valor}>
                {valor}
              </option>
            ))}
            <option value={OUTRO}>{OUTRO}</option>
          </select>
        </div>
        {tipo === OUTRO ? (
          <div className="field">
            <label htmlFor="unidade-tipo-outro">Qual tipo? *</label>
            <input
              className="input"
              id="unidade-tipo-outro"
              type="text"
              maxLength={40}
              value={tipoOutro}
              onChange={(event) => setTipoOutro(event.target.value)}
              placeholder="Ex.: Pelotão"
            />
          </div>
        ) : null}
        <div className="field span-2">
          <label htmlFor="unidade-nome">Nome *</label>
          <input
            className="input"
            id="unidade-nome"
            type="text"
            maxLength={120}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Tecnologia da Informação"
          />
        </div>
        <div className="field span-2">
          <label htmlFor="unidade-superior">Unidade superior</label>
          <UnidadeSelect
            id="unidade-superior"
            value={superior}
            onChange={setSuperior}
            permitida={permitida}
            opcaoVazia={permiteRaiz ? 'Empresa (nível mais alto)' : undefined}
          />
        </div>
        <div className="field span-2">
          <label htmlFor="unidade-descricao">Descrição</label>
          <textarea
            className="textarea"
            id="unidade-descricao"
            maxLength={240}
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Resumo das responsabilidades"
          />
        </div>
        <div className="field">
          <label htmlFor="unidade-cor">Cor</label>
          <input
            className="color-input"
            id="unidade-cor"
            type="color"
            value={cor}
            onChange={(event) => setCor(event.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function EstruturaView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const novoParam = searchParams.get('novo') === '1';
  const { dados, usuario, arvore, removeUnidade } = useData();
  const { toast, confirm } = useUI();
  const [busca, setBusca] = useState('');
  const [recolhidos, setRecolhidos] = useState<string[]>([]);
  const [formulario, setFormulario] = useState<{ unidade: Unidade | null; paiId: string | null } | null>(null);
  const [empresaForm, setEmpresaForm] = useState(false);

  const termo = busca.trim().toLowerCase();
  const visiveis = useMemo(() => {
    if (!termo) return null;
    const encontrados = dados.unidades.filter(
      (unidade) =>
        unidade.nome.toLowerCase().indexOf(termo) !== -1 || unidade.tipo.toLowerCase().indexOf(termo) !== -1
    );
    const conjunto = new Set<string>();
    for (const unidade of encontrados) {
      conjunto.add(unidade.id);
      for (const pai of ancestrais(arvore, unidade.id)) conjunto.add(pai);
    }
    return conjunto;
  }, [termo, dados.unidades, arvore]);

  const filhosVisiveis = (paiId: string | null) =>
    filhosDe(dados.unidades, paiId).filter((unidade) => !visiveis || visiveis.has(unidade.id));

  const podeCriarRaiz = podeCriarUnidade(usuario, arvore, null);
  const podeEditarEmpresa = podeGerenciarEmpresa(usuario);
  const raizes = filhosVisiveis(null);

  const alternar = (id: string) => {
    setRecolhidos((atual) => (atual.indexOf(id) === -1 ? [...atual, id] : atual.filter((valor) => valor !== id)));
  };

  const comFilhos = dados.unidades.filter((unidade) => filhosDe(dados.unidades, unidade.id).length);
  const tudoExpandido =
    comFilhos.length > 0 && comFilhos.every((unidade) => recolhidos.indexOf(unidade.id) === -1);

  const alternarTudo = () => {
    if (tudoExpandido) {
      setRecolhidos(dados.unidades.map((unidade) => unidade.id));
      setBusca('');
      return;
    }
    setRecolhidos([]);
  };

  useEffect(() => {
    if (!novoParam || !podeCriarRaiz) return;
    setFormulario({ unidade: null, paiId: null });
    router.replace(pathname);
  }, [novoParam, podeCriarRaiz, router, pathname]);

  const excluir = async (unidade: Unidade) => {
    const counts = countsUnidade(dados, new Set([unidade.id]));
    const superior = unidade.paiId ? caminhoTexto(dados.unidades, unidade.paiId) : ROTULO_GERAL;
    const ok = await confirm({
      title: 'Excluir unidade',
      message:
        'Excluir a unidade "' +
        unidade.nome +
        '"? ' +
        contagemCartoes(counts.missoes) +
        ', ' +
        counts.wiki +
        ' página(s) da wiki e ' +
        counts.scripts +
        ' script(s) desta unidade passarão para ' +
        superior +
        '.',
      confirmLabel: 'Excluir',
      danger: true
    });
    if (!ok) return;
    try {
      const movidos = await removeUnidade(unidade.id);
      const total = movidos.missoes + movidos.wiki + movidos.scripts;
      toast(total ? total + ' item(ns) movido(s) para ' + superior + '.' : 'Unidade excluída.');
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    }
  };

  const renderNo = (unidade: Unidade) => {
    const filhos = filhosVisiveis(unidade.id);
    const aberto = Boolean(visiveis) || recolhidos.indexOf(unidade.id) === -1;
    const counts = countsUnidade(dados, descendentes(arvore, unidade.id));
    const pessoas = dados.pessoas.filter((pessoa) => pessoa.unidadeId === unidade.id);
    const chefes = pessoas.filter((pessoa) => pessoa.papeis.includes('chefe') || pessoa.papeis.includes('lider'));
    const cor = safeColor(unidade.cor);
    const propria = usuario.unidadeId === unidade.id;
    return (
      <li data-id={unidade.id} key={unidade.id}>
        <article className="card org-node">
          <span className="org-stripe" style={{ background: cor }} />
          <div className="org-node-body">
            <div className="org-node-head">
              {filhosDe(dados.unidades, unidade.id).length ? (
                <button
                  className="icon-btn org-toggle"
                  type="button"
                  aria-expanded={aberto}
                  aria-label={(aberto ? 'Recolher ' : 'Expandir ') + unidade.nome}
                  onClick={() => alternar(unidade.id)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              ) : (
                <span className="org-toggle-space" aria-hidden="true" />
              )}
              <div className="org-node-title">
                <span className="badge" style={{ background: cor + '22', color: cor }}>
                  {unidade.tipo}
                </span>
                <h4>{unidade.nome}</h4>
                {propria ? <span className="badge badge-accent">Sua unidade</span> : null}
              </div>
              <div className="org-node-actions">
                <Link className="btn btn-sm btn-ghost" href={'/usuarios?unidade=' + encodeURIComponent(unidade.id)}>
                  Ver pessoas
                </Link>
                {podeCriarUnidade(usuario, arvore, unidade.id) ? (
                  <button
                    className="btn btn-sm"
                    type="button"
                    onClick={() => setFormulario({ unidade: null, paiId: unidade.id })}
                  >
                    + Subunidade
                  </button>
                ) : null}
                {podeEditarUnidade(usuario, arvore, unidade.id) ? (
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => setFormulario({ unidade, paiId: unidade.paiId })}
                    aria-label={'Editar unidade ' + unidade.nome}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 20h4l10-10-4-4L4 16v4Z" />
                      <path d="m14 6 4 4" />
                    </svg>
                  </button>
                ) : null}
                {podeExcluirUnidade(usuario, arvore, unidade.id) ? (
                  <button
                    className="icon-btn btn-icon-danger"
                    type="button"
                    onClick={() => excluir(unidade)}
                    aria-label={'Excluir unidade ' + unidade.nome}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 7h16" />
                      <path d="M9 7V4h6v3" />
                      <path d="M6 7l1 13h10l1-13" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>
            <p className="org-node-desc">{unidade.descricao || 'Sem descrição.'}</p>
            <div className="org-node-meta">
              {chefes.map((pessoa) => (
                <span className="chip-pessoa" key={pessoa.id}>
                  <span className="avatar avatar-xs" aria-hidden="true">
                    {initials(pessoa.nome)}
                  </span>
                  {pessoa.nome}
                  <span className="muted small">{PAPEIS[pessoa.papeis.includes('chefe') ? 'chefe' : 'lider']}</span>
                </span>
              ))}
              <span className="badge">{pessoas.length} pessoas</span>
              <span className="badge">{filhosDe(dados.unidades, unidade.id).length} subunidades</span>
              <span className="badge">{contagemCartoes(counts.missoes)}</span>
              <span className="badge">{counts.wiki} wiki</span>
              <span className="badge">{counts.scripts} scripts</span>
            </div>
          </div>
        </article>
        {filhos.length && aberto ? <ul className="org-children">{filhos.map(renderNo)}</ul> : null}
      </li>
    );
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Estrutura</h2>
          <p>Organograma da empresa com todos os níveis, pessoas e itens por unidade.</p>
        </div>
        <div className="page-actions">
          <button
            className="btn"
            type="button"
            aria-expanded={tudoExpandido}
            onClick={alternarTudo}
          >
            {tudoExpandido ? 'Recolher tudo' : 'Expandir tudo'}
          </button>
          {podeCriarRaiz ? (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => setFormulario({ unidade: null, paiId: null })}
            >
              + Novo
            </button>
          ) : null}
        </div>
      </div>
      <div className="toolbar">
        <div className="grow">
          <label className="visually-hidden" htmlFor="estrutura-busca">
            Buscar unidade
          </label>
          <input
            className="input"
            id="estrutura-busca"
            type="search"
            placeholder="Buscar por nome ou tipo"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>
      </div>
      <section className="card org-root" id="estrutura-raiz">
        <span className="org-stripe" style={{ background: safeColor(dados.empresa ? dados.empresa.cor : '') }} />
        <div className="org-root-body">
          <div className="org-node-head">
            <div className="org-node-title">
              <span className="badge badge-accent">Empresa</span>
              <h3>{dados.empresa ? dados.empresa.nome : 'Empresa'}</h3>
            </div>
            <div className="org-node-actions">
              {podeEditarEmpresa ? (
                <button className="btn btn-sm" type="button" onClick={() => setEmpresaForm(true)}>
                  Editar empresa
                </button>
              ) : null}
            </div>
          </div>
          <p className="org-node-desc">{dados.empresa && dados.empresa.descricao ? dados.empresa.descricao : 'Sem descrição.'}</p>
          <div className="org-node-meta">
            <span className="badge">{dados.unidades.length} unidades</span>
            <span className="badge">{dados.pessoas.length} pessoas</span>
          </div>
        </div>
      </section>
      {raizes.length ? (
        <ul className="org-tree">{raizes.map(renderNo)}</ul>
      ) : visiveis ? (
        <p className="empty">Nenhuma unidade encontrada.</p>
      ) : (
        <div className="card org-empty">
          <h3>Nenhuma unidade cadastrada</h3>
          <p>
            Comece pelas grandes áreas: departamentos, divisões, diretorias... Depois desça até equipes e squads,
            sem limite de níveis.
          </p>
          {podeCriarRaiz ? (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => setFormulario({ unidade: null, paiId: null })}
            >
              + Nova unidade
            </button>
          ) : null}
        </div>
      )}
      {formulario ? (
        <UnidadeFormModal
          unidade={formulario.unidade}
          paiId={formulario.paiId}
          onClose={() => setFormulario(null)}
        />
      ) : null}
      {empresaForm ? <EmpresaFormModal onClose={() => setEmpresaForm(false)} /> : null}
    </>
  );
}
