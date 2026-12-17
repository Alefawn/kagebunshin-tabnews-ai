'use client';

import { useState } from 'react';
import { useData } from '@/components/DataProvider';
import { useUI } from '@/components/UIProvider';
import { mensagemErro, safeColor } from '@/lib/utils';

export default function OnboardingView() {
  const { usuario, criarEmpresa, recarregar } = useData();
  const { toast } = useUI();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [cor, setCor] = useState(safeColor('#2563eb'));
  const [salvando, setSalvando] = useState(false);

  const criar = async () => {
    const valorNome = nome.trim();
    if (!valorNome) {
      toast('Informe o nome da empresa.', 'error');
      return;
    }
    setSalvando(true);
    try {
      await criarEmpresa({ nome: valorNome, descricao: descricao.trim(), cor });
      await recarregar();
      toast('Empresa criada.');
    } catch (erro) {
      toast(mensagemErro(erro), 'error');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="onboarding">
      <div className="card onboarding-card">
        <span className="badge badge-accent">Primeiro acesso</span>
        <h2>Bem-vindo, {usuario.nome || 'usuário'}</h2>
        <p>
          Sua conta ainda não está em nenhuma empresa. Crie a sua empresa para montar a estrutura
          organizacional, cadastrar pessoas e organizar missões, wiki e scripts.
        </p>
        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="onboarding-nome">Nome da empresa *</label>
            <input
              className="input"
              id="onboarding-nome"
              type="text"
              maxLength={120}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              placeholder="Ex.: Departamento de Ciência e Tecnologia"
            />
          </div>
          <div className="field span-2">
            <label htmlFor="onboarding-descricao">Descrição</label>
            <textarea
              className="textarea"
              id="onboarding-descricao"
              maxLength={240}
              value={descricao}
              onChange={(event) => setDescricao(event.target.value)}
              placeholder="Resumo da empresa"
            />
          </div>
          <div className="field">
            <label htmlFor="onboarding-cor">Cor</label>
            <input
              className="color-input"
              id="onboarding-cor"
              type="color"
              value={cor}
              onChange={(event) => setCor(event.target.value)}
            />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="button" onClick={criar} disabled={salvando}>
            {salvando ? 'Criando...' : 'Criar empresa'}
          </button>
        </div>
      </div>
      <div className="notice onboarding-notice" role="status">
        <div>
          <strong>Foi convidado por alguém?</strong>
          Peça para o admin da empresa adicionar o e-mail {usuario.email} em Pessoas.
        </div>
      </div>
    </div>
  );
}
