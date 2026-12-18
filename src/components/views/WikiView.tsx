'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useData } from '@/components/DataProvider';
import { Modal, useUI } from '@/components/UIProvider';
import UnidadeSelect from '@/components/UnidadeSelect';
import { renderMarkdown } from '@/lib/markdown';
import { descendentes, podeCriarItem, podeEditarItem, podeExcluirItem } from '@/lib/permissoes';
import { ROTULO_GERAL, opcoesUnidades, unidadeNome } from '@/lib/store';
import type { WikiPage } from '@/lib/types';
import { formatDate, mensagemErro, safeColor } from '@/lib/utils';

function WikiFormModal({
  pagina,
  onClose
}: {
  pagina?: WikiPage | null;
  onClose: (id?: string) => void;
}) {
  const { dados, usuario, arvore, addWiki, updateWiki } = useData();
  const { toast } = useUI();
  const edicao = Boolean(pagina);

  const permiteUnidade = (id: string) => podeCriarItem(usuario, arvore, id);
  const permiteGeral = podeCriarItem(usuario, arvore, null);
  const primeiraPermitida = opcoesUnidades(dados.unidades).find((opcao) => permiteUnidade(opcao.unidade.id));
  const unidadePadrao =
    usuario.unidadeId && permiteUnidade(usuario.unidadeId)
      ? usuario.unidadeId
      : primeiraPermitida
        ? primeiraPermitida.unidade.id
        : '';

  const [titulo, setTitulo] = useState(pagina ? pagina.titulo : '');
  const [unidadeId, setUnidadeId] = useState(pagina ? pagina.unidadeId : unidadePadrao);
  const [conteudo, setConteudo] = useState(pagina ? pagina.conteudo : '');
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const valorTitulo = titulo.trim();
    if (!valorTitulo) {
      toast('Informe o título da página.', 'error');
      return;
    }
    setSalvando(true);
    try {
      const dadosPagina = { titulo: valorTitulo, unidadeId, conteudo };
      if (pagina) {
        await updateWiki(pagina.id, dadosPagina);
        toast('Página atualizada.');
        onClose(pagina.id);
      } else {
        const id = await addWiki(dadosPagina);
        toast('Página criada.');
        onClose(id);
      }
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title={edicao ? 'Editar página' : 'Nova página'}
      wide
      onClose={() => onClose()}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => onClose()}>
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
          <label htmlFor="wiki-titulo">Título *</label>
          <input
            className="input"
            id="wiki-titulo"
            type="text"
            maxLength={90}
            value={titulo}
            onChange={(event) => setTitulo(event.target.value)}
            placeholder="Ex.: Como reiniciar o servidor de arquivos"
          />
        </div>
        <div className="field">
          <label htmlFor="wiki-unidade">Unidade</label>
          <UnidadeSelect
            id="wiki-unidade"
            value={unidadeId}
            onChange={setUnidadeId}
            permitida={permiteUnidade}
            opcaoVazia={permiteGeral ? ROTULO_GERAL : undefined}
          />
        </div>
        <div className="field span-2">
          <label htmlFor="wiki-conteudo">Conteúdo</label>
          <textarea
            className="textarea textarea-code"
            id="wiki-conteudo"
            value={conteudo}
            onChange={(event) => setConteudo(event.target.value)}
            placeholder={'# Título\n\nTexto com **negrito**, `código` e listas.'}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function WikiView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const novoParam = searchParams.get('novo') === '1';
  const { dados, usuario, arvore, removeWiki } = useData();
  const { toast, confirm } = useUI();
  const [selecionada, setSelecionada] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroUnidade, setFiltroUnidade] = useState('');
  const [incluirSubunidades, setIncluirSubunidades] = useState(true);
  const [formulario, setFormulario] = useState<{ pagina: WikiPage | null } | null>(null);

  const paginas = dados.wiki;
  const atual = paginas.find((item) => item.id === selecionada) || paginas[0] || null;
  const ativaId = atual ? atual.id : '';
  const termo = busca.trim().toLowerCase();
  const podeCriar =
    dados.unidades.some((unidade) => podeCriarItem(usuario, arvore, unidade.id)) ||
    podeCriarItem(usuario, arvore, null);
  const alcance = filtroUnidade
    ? incluirSubunidades
      ? descendentes(arvore, filtroUnidade)
      : new Set([filtroUnidade])
    : null;

  const lista = paginas.filter((pagina) => {
    if (alcance && !alcance.has(pagina.unidadeId)) return false;
    if (termo && pagina.titulo.toLowerCase().indexOf(termo) === -1) return false;
    return true;
  });

  useEffect(() => {
    if (!novoParam || !podeCriar) return;
    setFormulario({ pagina: null });
    router.replace(pathname);
  }, [novoParam, podeCriar, router, pathname]);

  const excluir = async (pagina: WikiPage) => {
    const ok = await confirm({
      title: 'Excluir página',
      message: 'Excluir a página "' + pagina.titulo + '"?',
      confirmLabel: 'Excluir',
      danger: true
    });
    if (!ok) return;
    try {
      await removeWiki(pagina.id);
      if (selecionada === pagina.id) setSelecionada('');
      toast('Página excluída.');
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    }
  };

  const unidade = atual ? dados.unidades.find((item) => item.id === atual.unidadeId) : undefined;
  const editavel = atual ? podeEditarItem(usuario, arvore, atual.unidadeId || null) : false;
  const excluivel = atual ? podeExcluirItem(usuario, arvore, atual.unidadeId || null) : false;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Wiki</h2>
          <p>Documentação interna com títulos, listas, negrito e blocos de código.</p>
        </div>
        <div className="page-actions">
          {podeCriar ? (
            <button className="btn btn-primary" type="button" onClick={() => setFormulario({ pagina: null })}>
              + Novo
            </button>
          ) : null}
        </div>
      </div>
      <div className="wiki-layout">
        <div className="card wiki-list">
          <div className="field">
            <label className="visually-hidden" htmlFor="wiki-busca">
              Buscar página
            </label>
            <input
              className="input"
              id="wiki-busca"
              type="search"
              placeholder="Buscar página"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="visually-hidden" htmlFor="wiki-filtro">
              Filtrar por unidade
            </label>
            <UnidadeSelect
              id="wiki-filtro"
              value={filtroUnidade}
              onChange={setFiltroUnidade}
              opcaoVazia="Todas as unidades"
            />
          </div>
          <div className="field">
            <label className="check" htmlFor="wiki-subunidades">
              <input
                id="wiki-subunidades"
                type="checkbox"
                checked={incluirSubunidades}
                onChange={(event) => setIncluirSubunidades(event.target.checked)}
              />
              Incluir subunidades
            </label>
          </div>
          <div className="wiki-items" id="wiki-items">
            {lista.length ? (
              lista.map((pagina) => (
                <button
                  type="button"
                  className={'wiki-item' + (pagina.id === ativaId ? ' active' : '')}
                  data-id={pagina.id}
                  key={pagina.id}
                  onClick={() => setSelecionada(pagina.id)}
                >
                  <strong>{pagina.titulo}</strong>
                  <small>{unidadeNome(dados, pagina.unidadeId || null)}</small>
                </button>
              ))
            ) : (
              <p className="empty">Nenhuma página encontrada.</p>
            )}
          </div>
        </div>
        <div className="card wiki-view" id="wiki-view">
          {atual ? (
            <>
              <div className="wiki-view-head">
                <div>
                  <h2>{atual.titulo}</h2>
                  <div className="meta">
                    {unidade ? (
                      <span
                        className="badge"
                        style={{ background: safeColor(unidade.cor) + '22', color: safeColor(unidade.cor) }}
                      >
                        {unidadeNome(dados, atual.unidadeId || null)}
                      </span>
                    ) : (
                      <span className="badge">{ROTULO_GERAL}</span>
                    )}
                    <span>Atualizado em {formatDate(atual.atualizadoEm)}</span>
                  </div>
                </div>
                <div className="page-actions">
                  {editavel ? (
                    <button
                      className="btn btn-sm"
                      type="button"
                      onClick={() => setFormulario({ pagina: atual })}
                    >
                      Editar
                    </button>
                  ) : null}
                  {excluivel ? (
                    <button
                      className="btn btn-sm btn-ghost btn-icon-danger"
                      type="button"
                      onClick={() => excluir(atual)}
                    >
                      Excluir
                    </button>
                  ) : null}
                </div>
              </div>
              <div
                className="wiki-content"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(atual.conteudo) }}
              />
            </>
          ) : (
            <p className="empty">Nenhuma página na wiki. Crie a primeira página.</p>
          )}
        </div>
      </div>
      {formulario ? (
        <WikiFormModal
          pagina={formulario.pagina}
          onClose={(id) => {
            if (id) setSelecionada(id);
            setFormulario(null);
          }}
        />
      ) : null}
    </>
  );
}
