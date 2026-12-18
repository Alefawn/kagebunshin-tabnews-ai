'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useData } from '@/components/DataProvider';
import { Modal, useUI } from '@/components/UIProvider';
import UnidadeSelect from '@/components/UnidadeSelect';
import {
  descendentes,
  ehAdmin,
  estaNaSubarvore,
  papeisAtribuiveis,
  podeEditarUsuario,
  podeGerenciarUsuarios,
  TODOS_PAPEIS
} from '@/lib/permissoes';
import { DESCRICAO_PAPEIS, PAPEIS, caminhoTexto } from '@/lib/store';
import type { Papel, Usuario } from '@/lib/types';
import { initials, mensagemErro } from '@/lib/utils';

function UsuarioFormModal({
  alvo,
  onClose,
  onSalvo
}: {
  alvo?: Usuario | null;
  onClose: () => void;
  onSalvo: () => void;
}) {
  const { usuario, arvore, criarUsuario, atualizarUsuario } = useData();
  const { toast } = useUI();
  const edicao = Boolean(alvo);
  const [nome, setNome] = useState(alvo ? alvo.nome : '');
  const [email, setEmail] = useState(alvo ? alvo.email : '');
  const [senha, setSenha] = useState('');
  const [unidadeId, setUnidadeId] = useState(alvo ? alvo.unidadeId || '' : usuario.unidadeId || '');
  const [papeisSelecionados, setPapeisSelecionados] = useState<Papel[]>(
    alvo ? (alvo.papeis.length ? alvo.papeis : [alvo.papel]) : ['usuario']
  );
  const [cargo, setCargo] = useState(alvo ? alvo.cargo : '');
  const [ativo, setAtivo] = useState(alvo ? alvo.ativo : true);
  const [salvando, setSalvando] = useState(false);

  const papeis = papeisAtribuiveis(usuario, arvore, unidadeId || null);
  const chavePapeis = papeis.join(',');

  useEffect(() => {
    setPapeisSelecionados((atual) => {
      const mantidos = atual.filter((valor) => papeis.includes(valor));
      if (mantidos.length) return mantidos;
      return papeis.length ? [papeis[0]] : [];
    });
  }, [chavePapeis]);

  const alternarPapel = (valor: Papel) => {
    setPapeisSelecionados((atual) => {
      if (atual.includes(valor)) {
        if (atual.length === 1) return atual;
        return atual.filter((item) => item !== valor);
      }
      if (valor === 'usuario') return ['usuario'];
      const semUsuario: Papel[] = atual.filter((item) => item !== 'usuario');
      return TODOS_PAPEIS.filter((item) => semUsuario.includes(item) || item === valor);
    });
  };

  const salvar = async () => {
    const valorNome = nome.trim();
    const valorEmail = email.trim();
    if (!valorNome) {
      toast('Informe o nome.', 'error');
      return;
    }
    if (!valorEmail) {
      toast('Informe o e-mail.', 'error');
      return;
    }
    if (senha && senha.length < 8) {
      toast('A senha precisa ter pelo menos 8 caracteres.', 'error');
      return;
    }
    if (!papeis.length) {
      toast('Escolha uma unidade para esta pessoa.', 'error');
      return;
    }
    if (!papeisSelecionados.length) {
      toast('Escolha pelo menos um papel.', 'error');
      return;
    }
    setSalvando(true);
    try {
      const dadosUsuario = {
        nome: valorNome,
        email: valorEmail,
        senha: senha || undefined,
        papeis: papeisSelecionados,
        unidadeId: unidadeId || null,
        cargo: cargo.trim(),
        ativo
      };
      if (alvo) {
        await atualizarUsuario(alvo.id, dadosUsuario);
        toast('Pessoa atualizada.');
      } else {
        const criado = await criarUsuario(dadosUsuario);
        toast(criado.vinculado ? 'Conta existente vinculada à empresa.' : 'Pessoa adicionada.');
      }
      onSalvo();
      onClose();
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title={edicao ? 'Editar pessoa' : 'Nova pessoa'}
      wide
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
          <label htmlFor="pessoa-nome">Nome *</label>
          <input
            className="input"
            id="pessoa-nome"
            type="text"
            maxLength={60}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="pessoa-email">E-mail *</label>
          <input
            className="input"
            id="pessoa-email"
            type="email"
            maxLength={90}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field span-2">
          <label htmlFor="pessoa-senha">{edicao ? 'Nova senha' : 'Senha'}</label>
          <input
            className="input"
            id="pessoa-senha"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            placeholder={edicao ? 'Deixe em branco para manter' : 'Mínimo de 8 caracteres'}
          />
          <small className="auth-hint">
            {edicao
              ? 'Opcional: preencha para trocar a senha desta pessoa.'
              : 'Obrigatória para contas novas. Se o e-mail já tiver uma conta sem empresa, ela será vinculada e a senha ignorada.'}
          </small>
        </div>
        <div className="field span-2">
          <label htmlFor="pessoa-unidade">Unidade</label>
          <UnidadeSelect
            id="pessoa-unidade"
            value={unidadeId}
            onChange={setUnidadeId}
            permitida={(id) => papeisAtribuiveis(usuario, arvore, id).length > 0}
            opcaoVazia={ehAdmin(usuario) ? 'Sem unidade' : undefined}
          />
        </div>
        <div className="field span-2">
          <label>Papéis *</label>
          <div className="papel-cards" role="group" aria-label="Papéis">
            {papeis.map((valor) => (
              <label
                className={'papel-card' + (papeisSelecionados.includes(valor) ? ' active' : '')}
                key={valor}
              >
                <input
                  type="checkbox"
                  name="pessoa-papeis"
                  value={valor}
                  checked={papeisSelecionados.includes(valor)}
                  onChange={() => alternarPapel(valor)}
                />
                <span className={'badge badge-' + valor}>{PAPEIS[valor]}</span>
                <small>{DESCRICAO_PAPEIS[valor]}</small>
              </label>
            ))}
          </div>
          {papeis.length ? null : <small className="auth-hint">Escolha uma unidade para definir os papéis.</small>}
        </div>
        <div className="field">
          <label htmlFor="pessoa-cargo">Cargo</label>
          <input
            className="input"
            id="pessoa-cargo"
            type="text"
            maxLength={60}
            value={cargo}
            onChange={(event) => setCargo(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="pessoa-ativo">Status</label>
          <label className="check" htmlFor="pessoa-ativo">
            <input
              id="pessoa-ativo"
              type="checkbox"
              checked={ativo}
              onChange={(event) => setAtivo(event.target.checked)}
            />
            Pessoa ativa
          </label>
        </div>
      </div>
    </Modal>
  );
}

export default function UsuariosView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const unidadeParam = searchParams.get('unidade') || '';
  const novoParam = searchParams.get('novo') === '1';
  const { dados, usuario, arvore, listarUsuarios, removerUsuario, recarregar } = useData();
  const { toast, confirm } = useUI();
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroPapel, setFiltroPapel] = useState('');
  const [filtroUnidade, setFiltroUnidade] = useState(unidadeParam);
  const [incluirSubunidades, setIncluirSubunidades] = useState(true);
  const [formulario, setFormulario] = useState<{ alvo: Usuario | null } | null>(null);
  const permitido = podeGerenciarUsuarios(usuario);

  useEffect(() => {
    setFiltroUnidade(unidadeParam);
  }, [unidadeParam]);

  const carregar = useCallback(async () => {
    try {
      const lista = await listarUsuarios();
      setUsuarios(lista);
      setErro('');
    } catch (falha) {
      setErro(mensagemErro(falha));
    }
  }, [listarUsuarios]);

  useEffect(() => {
    if (!permitido) return;
    carregar();
  }, [carregar, permitido]);

  useEffect(() => {
    if (!novoParam || !permitido) return;
    setFormulario({ alvo: null });
    router.replace(pathname);
  }, [novoParam, permitido, router, pathname]);

  if (!permitido) {
    return <p className="empty">Acesso restrito.</p>;
  }

  const termo = busca.trim().toLowerCase();
  const alcance = filtroUnidade ? descendentes(arvore, filtroUnidade) : null;
  const lista = (usuarios || []).filter((item) => {
    if (termo && (item.nome + ' ' + item.email + ' ' + item.cargo).toLowerCase().indexOf(termo) === -1) return false;
    if (filtroPapel && (item.papeis.length ? item.papeis : [item.papel]).indexOf(filtroPapel as Papel) === -1)
      return false;
    if (alcance) {
      if (!item.unidadeId) return false;
      if (incluirSubunidades ? !alcance.has(item.unidadeId) : item.unidadeId !== filtroUnidade) return false;
    }
    return true;
  });

  const recarregarTudo = async () => {
    await carregar();
    await recarregar();
  };

  const excluir = async (item: Usuario) => {
    const ok = await confirm({
      title: 'Excluir pessoa',
      message: 'Excluir a conta de "' + item.nome + '"?',
      confirmLabel: 'Excluir',
      danger: true
    });
    if (!ok) return;
    try {
      await removerUsuario(item.id);
      toast('Pessoa excluída.');
      await recarregarTudo();
    } catch (falha) {
      toast(mensagemErro(falha), 'error');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Pessoas</h2>
          <p>Quem tem acesso à empresa, em qual unidade e com qual papel.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" type="button" onClick={() => setFormulario({ alvo: null })}>
            + Novo
          </button>
        </div>
      </div>
      <div className="toolbar">
        <div className="field grow">
          <label htmlFor="pessoas-busca">Buscar</label>
          <input
            className="input"
            id="pessoas-busca"
            type="search"
            placeholder="Nome, e-mail ou cargo"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="pessoas-unidade">Unidade</label>
          <UnidadeSelect
            id="pessoas-unidade"
            value={filtroUnidade}
            onChange={setFiltroUnidade}
            opcaoVazia="Todas as unidades"
            permitida={(id) =>
              ehAdmin(usuario) || (usuario.unidadeId ? estaNaSubarvore(arvore, usuario.unidadeId, id) : false)
            }
          />
        </div>
        <div className="field">
          <label htmlFor="pessoas-subunidades">Subunidades</label>
          <label className="check" htmlFor="pessoas-subunidades">
            <input
              id="pessoas-subunidades"
              type="checkbox"
              checked={incluirSubunidades}
              onChange={(event) => setIncluirSubunidades(event.target.checked)}
            />
            Incluir subunidades
          </label>
        </div>
        <div className="field">
          <label htmlFor="pessoas-papel">Papel</label>
          <select
            className="select"
            id="pessoas-papel"
            value={filtroPapel}
            onChange={(event) => setFiltroPapel(event.target.value)}
          >
            <option value="">Todos</option>
            <option value="admin">Admin</option>
            <option value="chefe">Chefe</option>
            <option value="lider">Líder</option>
            <option value="usuario">Usuário</option>
          </select>
        </div>
      </div>
      {erro ? <p className="empty">{erro}</p> : null}
      <div className="card pessoa-list" id="pessoas-lista">
        {lista.length ? (
          lista.map((item) => {
            const editavel = podeEditarUsuario(usuario, arvore, {
              id: item.id,
              papel: item.papel,
              unidadeId: item.unidadeId
            });
            return (
              <div className="pessoa-row" data-id={item.id} key={item.id}>
                <span className="avatar" aria-hidden="true">
                  {initials(item.nome)}
                </span>
                <span className="pessoa-info">
                  <strong>{item.nome}</strong>
                  <small>{item.email}</small>
                </span>
                <span className="pessoa-cargo small muted">{item.cargo || 'Sem cargo'}</span>
                {(item.papeis.length ? item.papeis : [item.papel]).map((valor) => (
                  <span className={'badge badge-' + valor} key={valor}>
                    {PAPEIS[valor]}
                  </span>
                ))}
                <span className="pessoa-unidade small">
                  {item.unidadeId ? caminhoTexto(dados.unidades, item.unidadeId) : 'Sem unidade'}
                </span>
                {item.ativo ? null : <span className="badge badge-danger">Inativo</span>}
                <span className="acoes">
                  {editavel ? (
                    <button
                      className="icon-btn"
                      type="button"
                      onClick={() => setFormulario({ alvo: item })}
                      aria-label={'Editar pessoa ' + item.nome}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 20h4l10-10-4-4L4 16v4Z" />
                        <path d="m14 6 4 4" />
                      </svg>
                    </button>
                  ) : null}
                  {editavel && item.id !== usuario.id ? (
                    <button
                      className="icon-btn btn-icon-danger"
                      type="button"
                      onClick={() => excluir(item)}
                      aria-label={'Excluir pessoa ' + item.nome}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h16" />
                        <path d="M9 7V4h6v3" />
                        <path d="M6 7l1 13h10l1-13" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  ) : null}
                </span>
              </div>
            );
          })
        ) : (
          <p className="empty">Nenhuma pessoa encontrada.</p>
        )}
      </div>
      {formulario ? (
        <UsuarioFormModal alvo={formulario.alvo} onClose={() => setFormulario(null)} onSalvo={recarregarTudo} />
      ) : null}
    </>
  );
}
