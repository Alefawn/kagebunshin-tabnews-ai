'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useData } from '@/components/DataProvider';
import { Modal, useUI } from '@/components/UIProvider';
import UnidadeSelect from '@/components/UnidadeSelect';
import { descendentes, podeCriarItem, podeEditarItem, podeExcluirItem, podeGerenciarColunas } from '@/lib/permissoes';
import {
  PRIORIDADES,
  PRIORIDADE_VALORES,
  ROTULO_GERAL,
  byOrdem,
  contagemCartoes,
  lastColumnId,
  opcoesUnidades,
  unidadeNome
} from '@/lib/store';
import type { Coluna, Missao, Prioridade } from '@/lib/types';
import { formatDate, mensagemErro, safeColor, todayISO } from '@/lib/utils';

export function MissaoFormModal({
  missao,
  colunaId,
  onClose
}: {
  missao?: Missao | null;
  colunaId?: string;
  onClose: () => void;
}) {
  const { dados, usuario, arvore, addMissao, updateMissao, removeMissao } = useData();
  const { toast, confirm } = useUI();
  const edicao = Boolean(missao);
  const editavel = missao ? podeEditarItem(usuario, arvore, missao.unidadeId || null) : true;
  const podeExcluir = missao ? podeExcluirItem(usuario, arvore, missao.unidadeId || null) : false;
  const colunaAtual = missao ? missao.colunaId : colunaId || (dados.colunas[0] ? dados.colunas[0].id : '');

  const permiteUnidade = (id: string) => podeCriarItem(usuario, arvore, id);
  const permiteGeral = podeCriarItem(usuario, arvore, null);
  const primeiraPermitida = opcoesUnidades(dados.unidades).find((opcao) => permiteUnidade(opcao.unidade.id));
  const unidadePadrao =
    usuario.unidadeId && permiteUnidade(usuario.unidadeId)
      ? usuario.unidadeId
      : primeiraPermitida
        ? primeiraPermitida.unidade.id
        : '';

  const [titulo, setTitulo] = useState(missao ? missao.titulo : '');
  const [descricao, setDescricao] = useState(missao ? missao.descricao : '');
  const [unidadeId, setUnidadeId] = useState(missao ? missao.unidadeId : unidadePadrao);
  const [coluna, setColuna] = useState(colunaAtual);
  const [prioridade, setPrioridade] = useState<Prioridade>(missao ? missao.prioridade : 'media');
  const [responsavel, setResponsavel] = useState(missao ? missao.responsavel : '');
  const [prazo, setPrazo] = useState(missao ? missao.prazo : '');
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const valorTitulo = titulo.trim();
    if (!valorTitulo) {
      toast('Informe o título do cartão.', 'error');
      return;
    }
    setSalvando(true);
    try {
      const dadosMissao = {
        titulo: valorTitulo,
        descricao: descricao.trim(),
        unidadeId,
        colunaId: coluna,
        prioridade,
        responsavel: responsavel.trim(),
        prazo
      };
      if (missao) {
        await updateMissao(missao.id, dadosMissao);
        toast('Cartão atualizado.');
      } else {
        await addMissao(dadosMissao);
        toast('Cartão criado.');
      }
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!missao) return;
    const ok = await confirm({
      title: 'Excluir cartão',
      message: 'Excluir o cartão "' + missao.titulo + '"?',
      confirmLabel: 'Excluir',
      danger: true
    });
    if (!ok) return;
    try {
      await removeMissao(missao.id);
      toast('Cartão excluído.');
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    }
  };

  return (
    <Modal
      title={edicao ? (editavel ? 'Editar cartão' : 'Cartão') : 'Novo cartão'}
      wide
      onClose={onClose}
      footer={
        editavel ? (
          <>
            {podeExcluir ? (
              <button type="button" className="btn btn-danger" onClick={excluir}>
                Excluir
              </button>
            ) : null}
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={salvar} disabled={salvando}>
              Salvar
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Fechar
          </button>
        )
      }
    >
      <div className="form-grid">
        <div className="field span-2">
          <label htmlFor="missao-titulo">Título *</label>
          <input
            className="input"
            id="missao-titulo"
            type="text"
            maxLength={90}
            value={titulo}
            disabled={!editavel}
            onChange={(event) => setTitulo(event.target.value)}
            placeholder="Ex.: Revisar regras do firewall"
          />
        </div>
        <div className="field span-2">
          <label htmlFor="missao-descricao">Descrição</label>
          <textarea
            className="textarea"
            id="missao-descricao"
            maxLength={400}
            value={descricao}
            disabled={!editavel}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Detalhes do cartão"
          />
        </div>
        <div className="field">
          <label htmlFor="missao-unidade">Unidade</label>
          <UnidadeSelect
            id="missao-unidade"
            value={unidadeId}
            onChange={setUnidadeId}
            permitida={permiteUnidade}
            opcaoVazia={permiteGeral ? ROTULO_GERAL : undefined}
            disabled={!editavel}
          />
        </div>
        <div className="field">
          <label htmlFor="missao-coluna">Coluna</label>
          <select
            className="select"
            id="missao-coluna"
            value={coluna}
            disabled={!editavel}
            onChange={(event) => setColuna(event.target.value)}
          >
            {dados.colunas.map((item) => (
              <option value={item.id} key={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="missao-prioridade">Prioridade</label>
          <select
            className="select"
            id="missao-prioridade"
            value={prioridade}
            disabled={!editavel}
            onChange={(event) => setPrioridade(event.target.value as Prioridade)}
          >
            {PRIORIDADE_VALORES.map((valor) => (
              <option value={valor} key={valor}>
                {PRIORIDADES[valor]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="missao-responsavel">Responsável</label>
          <input
            className="input"
            id="missao-responsavel"
            type="text"
            maxLength={60}
            value={responsavel}
            disabled={!editavel}
            onChange={(event) => setResponsavel(event.target.value)}
            placeholder="Nome do responsável"
          />
        </div>
        <div className="field">
          <label htmlFor="missao-prazo">Prazo</label>
          <input
            className="input"
            id="missao-prazo"
            type="date"
            value={prazo}
            disabled={!editavel}
            onChange={(event) => setPrazo(event.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

function ColunaNomeModal({ coluna, onClose }: { coluna: Coluna; onClose: () => void }) {
  const { updateColuna } = useData();
  const { toast } = useUI();
  const [nome, setNome] = useState(coluna.nome);
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const valorNome = nome.trim();
    if (!valorNome) {
      toast('Informe o nome da coluna.', 'error');
      return;
    }
    setSalvando(true);
    try {
      await updateColuna(coluna.id, { nome: valorNome });
      toast('Coluna renomeada.');
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title="Renomear coluna"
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
      <div className="field">
        <label htmlFor="coluna-nome">Nome</label>
        <input
          className="input"
          id="coluna-nome"
          type="text"
          maxLength={40}
          value={nome}
          onChange={(event) => setNome(event.target.value)}
        />
      </div>
    </Modal>
  );
}

function ColunaCorModal({ coluna, onClose }: { coluna: Coluna; onClose: () => void }) {
  const { updateColuna } = useData();
  const { toast } = useUI();
  const [cor, setCor] = useState(safeColor(coluna.cor));
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    setSalvando(true);
    try {
      await updateColuna(coluna.id, { cor });
      toast('Cor atualizada.');
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title="Cor da coluna"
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
      <div className="field">
        <label htmlFor="coluna-cor">Cor</label>
        <input
          className="color-input"
          id="coluna-cor"
          type="color"
          value={cor}
          onChange={(event) => setCor(event.target.value)}
        />
      </div>
    </Modal>
  );
}

function NovaColunaModal({ onClose }: { onClose: () => void }) {
  const { addColuna } = useData();
  const { toast } = useUI();
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#64748b');
  const [salvando, setSalvando] = useState(false);

  const adicionar = async () => {
    const valorNome = nome.trim();
    if (!valorNome) {
      toast('Informe o nome da coluna.', 'error');
      return;
    }
    setSalvando(true);
    try {
      await addColuna(valorNome, cor);
      toast('Coluna adicionada.');
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title="Adicionar coluna"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={adicionar} disabled={salvando}>
            Adicionar
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-2">
          <label htmlFor="nova-coluna-nome">Nome *</label>
          <input
            className="input"
            id="nova-coluna-nome"
            type="text"
            maxLength={40}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Aguardando terceiros"
          />
        </div>
        <div className="field">
          <label htmlFor="nova-coluna-cor">Cor</label>
          <input
            className="color-input"
            id="nova-coluna-cor"
            type="color"
            value={cor}
            onChange={(event) => setCor(event.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function MissoesView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const unidadeParam = searchParams.get('unidade') || '';
  const novoParam = searchParams.get('novo') === '1';
  const { dados, usuario, arvore, moveColuna, removeColuna, moveMissao } = useData();
  const { toast, confirm } = useUI();
  const [filtroUnidade, setFiltroUnidade] = useState(unidadeParam);
  const [incluirSubunidades, setIncluirSubunidades] = useState(true);
  const [filtroPrioridade, setFiltroPrioridade] = useState('');
  const [busca, setBusca] = useState('');
  const [menuAberto, setMenuAberto] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ colunaId: string; index: number } | null>(null);
  const [formulario, setFormulario] = useState<{ missao: Missao | null; colunaId?: string } | null>(null);
  const [colunaForm, setColunaForm] = useState<{ modo: 'renomear' | 'cor'; coluna: Coluna } | null>(null);
  const [novaColuna, setNovaColuna] = useState(false);
  const dragIdRef = useRef<string | null>(null);
  const ultimoDrag = useRef(0);

  useEffect(() => {
    setFiltroUnidade(unidadeParam);
  }, [unidadeParam]);

  useEffect(() => {
    if (!menuAberto) return;
    const aoClicar = (event: MouseEvent) => {
      const alvo = event.target as HTMLElement | null;
      if (alvo && typeof alvo.closest === 'function' && alvo.closest('.column-head')) return;
      setMenuAberto(null);
    };
    document.addEventListener('click', aoClicar);
    return () => document.removeEventListener('click', aoClicar);
  }, [menuAberto]);

  const termo = busca.trim().toLowerCase();
  const ultimaColuna = lastColumnId(dados);
  const gerenciaColunas = podeGerenciarColunas(usuario);
  const podeCriarMissao =
    dados.unidades.some((unidade) => podeCriarItem(usuario, arvore, unidade.id)) ||
    podeCriarItem(usuario, arvore, null);
  const alcance = filtroUnidade
    ? incluirSubunidades
      ? descendentes(arvore, filtroUnidade)
      : new Set([filtroUnidade])
    : null;

  useEffect(() => {
    if (!novoParam || !podeCriarMissao) return;
    setFormulario({ missao: null });
    router.replace(pathname);
  }, [novoParam, podeCriarMissao, router, pathname]);

  const missoesDaColuna = (colunaId: string) => {
    return dados.missoes
      .filter((missao) => {
        if (missao.colunaId !== colunaId) return false;
        if (alcance && !alcance.has(missao.unidadeId)) return false;
        if (filtroPrioridade && missao.prioridade !== filtroPrioridade) return false;
        if (termo) {
          const alvo = (missao.titulo + ' ' + missao.descricao + ' ' + missao.responsavel).toLowerCase();
          if (alvo.indexOf(termo) === -1) return false;
        }
        return true;
      })
      .sort(byOrdem);
  };

  const abrirMissao = (id: string) => {
    if (Date.now() - ultimoDrag.current <= 200) return;
    const missao = dados.missoes.find((item) => item.id === id);
    if (missao) setFormulario({ missao });
  };

  const onDragStart = (event: DragEvent<HTMLElement>, missao: Missao) => {
    dragIdRef.current = missao.id;
    event.dataTransfer.effectAllowed = 'move';
    try {
      event.dataTransfer.setData('text/plain', missao.id);
    } catch {}
    window.setTimeout(() => setDragId(missao.id), 0);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>, colunaId: string) => {
    if (!dragIdRef.current) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const body = event.currentTarget;
    const cards = Array.from(body.querySelectorAll<HTMLElement>('.mission-card:not(.dragging)'));
    let indice = cards.length;
    for (let i = 0; i < cards.length; i++) {
      const rect = cards[i].getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) {
        indice = i;
        break;
      }
    }
    setDropTarget({ colunaId, index: indice });
  };

  const onDrop = (event: DragEvent<HTMLDivElement>, colunaId: string) => {
    event.preventDefault();
    const id = dragIdRef.current;
    if (!id) return;
    const body = event.currentTarget;
    const fallback = body.querySelectorAll('.mission-card').length;
    const indice = dropTarget && dropTarget.colunaId === colunaId ? dropTarget.index : fallback;
    dragIdRef.current = null;
    setDragId(null);
    setDropTarget(null);
    ultimoDrag.current = Date.now();
    moveMissao(id, colunaId, indice).catch((erro) => toast(mensagemErro(erro), 'error'));
  };

  const onDragEnd = () => {
    dragIdRef.current = null;
    setDragId(null);
    setDropTarget(null);
    ultimoDrag.current = Date.now();
  };

  const onDragLeave = (event: DragEvent<HTMLDivElement>, colunaId: string) => {
    const body = event.currentTarget;
    const relacionado = event.relatedTarget as Node | null;
    if (relacionado && body.contains(relacionado)) return;
    setDropTarget((atual) => (atual && atual.colunaId === colunaId ? null : atual));
  };

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>, id: string) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    abrirMissao(id);
  };

  const excluirColuna = async (coluna: Coluna) => {
    const total = dados.missoes.filter((missao) => missao.colunaId === coluna.id).length;
    if (total > 0) {
      toast('Mova ' + contagemCartoes(total) + ' desta coluna antes de excluí-la.', 'error');
      return;
    }
    const ok = await confirm({
      title: 'Excluir coluna',
      message: 'Excluir a coluna "' + coluna.nome + '"?',
      confirmLabel: 'Excluir',
      danger: true
    });
    if (!ok) return;
    try {
      await removeColuna(coluna.id);
      toast('Coluna excluída.');
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    }
  };

  const renderCard = (missao: Missao) => {
    const unidade = dados.unidades.find((item) => item.id === missao.unidadeId);
    const atrasada = Boolean(missao.prazo) && missao.prazo < todayISO() && missao.colunaId !== ultimaColuna;
    const cor = unidade ? safeColor(unidade.cor) : '';
    const editavel = podeEditarItem(usuario, arvore, missao.unidadeId || null);
    return (
      <article
        className={'mission-card' + (dragId === missao.id ? ' dragging' : '')}
        draggable={editavel}
        tabIndex={0}
        role="button"
        data-id={missao.id}
        key={missao.id}
        aria-label={(editavel ? 'Editar cartão ' : 'Ver cartão ') + missao.titulo}
        onClick={() => abrirMissao(missao.id)}
        onKeyDown={(event) => onCardKeyDown(event, missao.id)}
        onDragStart={(event) => onDragStart(event, missao)}
        onDragEnd={onDragEnd}
      >
        <div className="mission-top">
          <span className={'badge prio-' + missao.prioridade}>{PRIORIDADES[missao.prioridade] || 'Média'}</span>
          {unidade ? (
            <span className="badge" style={{ background: cor + '22', color: cor }}>
              {unidadeNome(dados, missao.unidadeId || null)}
            </span>
          ) : (
            <span className="badge">{ROTULO_GERAL}</span>
          )}
        </div>
        <h4>{missao.titulo}</h4>
        <div className="mission-foot">
          <span className="responsavel">{missao.responsavel || 'Sem responsável'}</span>
          {missao.prazo ? (
            <span className={atrasada ? 'overdue' : undefined}>{formatDate(missao.prazo)}</span>
          ) : null}
        </div>
      </article>
    );
  };

  const renderColuna = (coluna: Coluna, indice: number) => {
    const missoes = missoesDaColuna(coluna.id);
    const marcador = dropTarget && dropTarget.colunaId === coluna.id ? dropTarget.index : -1;
    const conteudo: ReactNode[] = [];
    let contador = 0;
    missoes.forEach((missao) => {
      if (marcador === contador) conteudo.push(<div className="drop-marker" key="drop-marker" />);
      conteudo.push(renderCard(missao));
      if (missao.id !== dragId) contador += 1;
    });
    if (marcador >= contador) conteudo.push(<div className="drop-marker" key="drop-marker-fim" />);

    return (
      <section className="column" data-coluna={coluna.id} key={coluna.id}>
        <header className="column-head">
          <span className="dot" style={{ background: safeColor(coluna.cor) }} />
          <h3>{coluna.nome}</h3>
          <span className="count">{missoes.length}</span>
          {gerenciaColunas ? (
            <>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setMenuAberto((atual) => (atual === coluna.id ? null : coluna.id))}
                aria-label={'Ações da coluna ' + coluna.nome}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="5" cy="12" r="1.4" />
                  <circle cx="12" cy="12" r="1.4" />
                  <circle cx="19" cy="12" r="1.4" />
                </svg>
              </button>
              <div className={'menu' + (menuAberto === coluna.id ? ' open' : '')} role="menu">
                <button
                  type="button"
                  onClick={() => {
                    setMenuAberto(null);
                    setColunaForm({ modo: 'renomear', coluna });
                  }}
                >
                  Renomear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuAberto(null);
                    setColunaForm({ modo: 'cor', coluna });
                  }}
                >
                  Mudar cor
                </button>
                <button
                  type="button"
                  disabled={indice === 0}
                  onClick={() => {
                    setMenuAberto(null);
                    moveColuna(coluna.id, -1).catch((erro) => toast(mensagemErro(erro), 'error'));
                  }}
                >
                  Mover para a esquerda
                </button>
                <button
                  type="button"
                  disabled={indice === dados.colunas.length - 1}
                  onClick={() => {
                    setMenuAberto(null);
                    moveColuna(coluna.id, 1).catch((erro) => toast(mensagemErro(erro), 'error'));
                  }}
                >
                  Mover para a direita
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    setMenuAberto(null);
                    excluirColuna(coluna);
                  }}
                >
                  Excluir coluna
                </button>
              </div>
            </>
          ) : null}
        </header>
        <div
          className={'column-body' + (dropTarget && dropTarget.colunaId === coluna.id ? ' drop-target' : '')}
          data-coluna={coluna.id}
          onDragOver={(event) => onDragOver(event, coluna.id)}
          onDrop={(event) => onDrop(event, coluna.id)}
          onDragLeave={(event) => onDragLeave(event, coluna.id)}
        >
          {conteudo.length ? conteudo : <p className="column-empty">Arraste cartões para cá</p>}
        </div>
        {podeCriarMissao ? (
          <button
            className="btn btn-ghost btn-sm btn-block"
            type="button"
            onClick={() => setFormulario({ missao: null, colunaId: coluna.id })}
          >
            + Novo cartão
          </button>
        ) : null}
      </section>
    );
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Kanban</h2>
          <p>Arraste os cartões entre as colunas para atualizar o andamento.</p>
        </div>
        <div className="page-actions">
          {gerenciaColunas ? (
            <button className="btn" type="button" onClick={() => setNovaColuna(true)}>
              + Coluna
            </button>
          ) : null}
          {podeCriarMissao ? (
            <button className="btn btn-primary" type="button" onClick={() => setFormulario({ missao: null })}>
              + Novo
            </button>
          ) : null}
        </div>
      </div>
      <div className="toolbar">
        <div className="field">
          <label htmlFor="filtro-unidade">Unidade</label>
          <UnidadeSelect
            id="filtro-unidade"
            value={filtroUnidade}
            onChange={setFiltroUnidade}
            opcaoVazia="Todas as unidades"
          />
        </div>
        <div className="field">
          <label htmlFor="filtro-subunidades">Subunidades</label>
          <label className="check" htmlFor="filtro-subunidades">
            <input
              id="filtro-subunidades"
              type="checkbox"
              checked={incluirSubunidades}
              onChange={(event) => setIncluirSubunidades(event.target.checked)}
            />
            Incluir subunidades
          </label>
        </div>
        <div className="field">
          <label htmlFor="filtro-prioridade">Prioridade</label>
          <select
            className="select"
            id="filtro-prioridade"
            value={filtroPrioridade}
            onChange={(event) => setFiltroPrioridade(event.target.value)}
          >
            <option value="">Todas</option>
            {PRIORIDADE_VALORES.map((valor) => (
              <option value={valor} key={valor}>
                {PRIORIDADES[valor]}
              </option>
            ))}
          </select>
        </div>
        <div className="field grow">
          <label htmlFor="filtro-busca">Buscar</label>
          <input
            className="input"
            id="filtro-busca"
            type="search"
            placeholder="Título, descrição ou responsável"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>
      </div>
      <div className="kanban" id="kanban">
        {dados.colunas.map((coluna, indice) => renderColuna(coluna, indice))}
      </div>
      {formulario ? (
        <MissaoFormModal
          missao={formulario.missao}
          colunaId={formulario.colunaId}
          onClose={() => setFormulario(null)}
        />
      ) : null}
      {colunaForm && colunaForm.modo === 'renomear' ? (
        <ColunaNomeModal coluna={colunaForm.coluna} onClose={() => setColunaForm(null)} />
      ) : null}
      {colunaForm && colunaForm.modo === 'cor' ? (
        <ColunaCorModal coluna={colunaForm.coluna} onClose={() => setColunaForm(null)} />
      ) : null}
      {novaColuna ? <NovaColunaModal onClose={() => setNovaColuna(false)} /> : null}
    </>
  );
}
