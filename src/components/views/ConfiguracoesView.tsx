'use client';

import { useState } from 'react';
import { useData } from '@/components/DataProvider';
import { useUI } from '@/components/UIProvider';
import { podeGerenciarEmpresa } from '@/lib/permissoes';
import { PAPEIS } from '@/lib/store';
import type { Tema } from '@/lib/types';
import { mensagemErro, safeColor } from '@/lib/utils';

const VERSAO = '1.0.0';

const TEMAS: { valor: Tema; rotulo: string }[] = [
  { valor: 'light', rotulo: 'Claro' },
  { valor: 'dark', rotulo: 'Escuro' },
  { valor: 'system', rotulo: 'Sistema' }
];

export default function ConfiguracoesView() {
  const { dados, usuario, tema, setTema, updateEmpresa } = useData();
  const { toast } = useUI();
  const empresa = dados.empresa;
  const [nomeEmpresa, setNomeEmpresa] = useState(empresa ? empresa.nome : '');
  const [descricaoEmpresa, setDescricaoEmpresa] = useState(empresa ? empresa.descricao : '');
  const [corEmpresa, setCorEmpresa] = useState(safeColor(empresa ? empresa.cor : '#2563eb'));
  const [salvandoEmpresa, setSalvandoEmpresa] = useState(false);
  const gerenciaEmpresa = podeGerenciarEmpresa(usuario);
  const papeisUsuario = usuario.papeis.length ? usuario.papeis : [usuario.papel];

  const salvarEmpresa = async () => {
    const valorNome = nomeEmpresa.trim();
    if (!valorNome) {
      toast('Informe o nome da empresa.', 'error');
      return;
    }
    setSalvandoEmpresa(true);
    try {
      await updateEmpresa({ nome: valorNome, descricao: descricaoEmpresa.trim(), cor: corEmpresa });
      toast('Empresa atualizada.');
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvandoEmpresa(false);
    }
  };

  const exportar = () => {
    const conteudo = JSON.stringify(dados, null, 2);
    try {
      const blob = new Blob([conteudo], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'manager-dados.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Dados exportados.');
    } catch {
      toast('Não foi possível exportar os dados.', 'error');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Configurações</h2>
          <p>Preferências de aparência e exportação dos dados visíveis.</p>
        </div>
      </div>
      <div className="settings-grid">
        <div className="settings-col">
          {gerenciaEmpresa ? (
            <div className="card settings-card" id="config-empresa">
              <h3>Empresa</h3>
              <p>Nome, descrição e cor usados no organograma e na barra lateral.</p>
              <div className="form-grid">
                <div className="field span-2">
                  <label htmlFor="config-empresa-nome">Nome *</label>
                  <input
                    className="input"
                    id="config-empresa-nome"
                    type="text"
                    maxLength={120}
                    value={nomeEmpresa}
                    onChange={(event) => setNomeEmpresa(event.target.value)}
                  />
                </div>
                <div className="field span-2">
                  <label htmlFor="config-empresa-descricao">Descrição</label>
                  <textarea
                    className="textarea"
                    id="config-empresa-descricao"
                    maxLength={240}
                    value={descricaoEmpresa}
                    onChange={(event) => setDescricaoEmpresa(event.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="config-empresa-cor">Cor</label>
                  <input
                    className="color-input"
                    id="config-empresa-cor"
                    type="color"
                    value={corEmpresa}
                    onChange={(event) => setCorEmpresa(event.target.value)}
                  />
                </div>
              </div>
              <div className="settings-row">
                <button className="btn btn-primary" type="button" onClick={salvarEmpresa} disabled={salvandoEmpresa}>
                  Salvar empresa
                </button>
              </div>
            </div>
          ) : null}
          <div className="card settings-card">
            <h3>Dados</h3>
            <p>Baixe um JSON com as unidades, pessoas, cartões, páginas e scripts que você enxerga.</p>
            <div className="settings-row">
              <button className="btn" type="button" onClick={exportar}>
                Exportar dados visíveis (JSON)
              </button>
            </div>
          </div>
        </div>
        <div className="settings-col">
          <div className="card settings-card">
            <h3>Aparência</h3>
            <p>Escolha o tema da interface. A preferência fica salva neste navegador.</p>
            <div className="segmented" id="tema-opcoes" role="group" aria-label="Tema da interface">
              {TEMAS.map((item) => (
                <button
                  type="button"
                  data-tema={item.valor}
                  className={tema === item.valor ? 'active' : ''}
                  key={item.valor}
                  onClick={() => {
                    setTema(item.valor);
                    toast('Tema atualizado.');
                  }}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>
          </div>
          <div className="card settings-card">
            <h3>Sobre</h3>
            <div className="kv">
              <span>Versão</span>
              <strong>{VERSAO}</strong>
            </div>
            <div className="kv">
              <span>Seu papel</span>
              <strong>{papeisUsuario.map((papel) => PAPEIS[papel]).join(' · ')}</strong>
            </div>
            {usuario.papel === 'admin' ? (
              <>
                <div className="kv">
                  <span>Unidades</span>
                  <strong>{dados.unidades.length}</strong>
                </div>
                <div className="kv">
                  <span>Pessoas</span>
                  <strong>{dados.pessoas.length}</strong>
                </div>
                <div className="kv">
                  <span>Cartões</span>
                  <strong>{dados.missoes.length}</strong>
                </div>
                <div className="kv">
                  <span>Páginas na wiki</span>
                  <strong>{dados.wiki.length}</strong>
                </div>
                <div className="kv">
                  <span>Scripts</span>
                  <strong>{dados.scripts.length}</strong>
                </div>
              </>
            ) : null}
            <div className="settings-foot">
              <span>© {new Date().getFullYear()} Manager. Todos os direitos reservados.</span>
              <span>Desenvolvido por 2º Tenente EB Álefe Guilherme da Silva Lima.</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
