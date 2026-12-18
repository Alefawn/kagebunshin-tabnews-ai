import { readFile } from 'node:fs/promises';
import { randomBytes, scryptSync } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function falhar(mensagem) {
  console.error('Erro: ' + mensagem);
  process.exit(1);
}

function hashSenha(senha) {
  const salt = randomBytes(16);
  const hash = scryptSync(senha, salt, 64);
  return 'scrypt$' + salt.toString('base64') + '$' + hash.toString('base64');
}

function dayOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) falhar('DATABASE_URL não definida. Copie .env.example para .env e rode de novo.');

const pool = new Pool({ connectionString: databaseUrl });

const COLUNAS = [
  { nome: 'A fazer', cor: '#64748b' },
  { nome: 'Em andamento', cor: '#2563eb' },
  { nome: 'Em revisão', cor: '#a855f7' },
  { nome: 'Concluído', cor: '#16a34a' }
];

const UNIDADES = [
  {
    chave: 'ti',
    pai: null,
    nome: 'Tecnologia da Informação',
    tipo: 'Divisão',
    descricao: 'Infraestrutura, suporte, redes e segurança da informação.',
    cor: '#2563eb'
  },
  {
    chave: 'sistemas',
    pai: 'ti',
    nome: 'Sistemas',
    tipo: 'Seção',
    descricao: 'Sistemas internos, integrações e banco de dados.',
    cor: '#6366f1'
  },
  {
    chave: 'redes',
    pai: 'ti',
    nome: 'Redes',
    tipo: 'Seção',
    descricao: 'Switches, firewall, links de internet e VPN.',
    cor: '#10b981'
  },
  {
    chave: 'suporte',
    pai: 'ti',
    nome: 'Suporte',
    tipo: 'Seção',
    descricao: 'Atendimento a usuários, chamados e manutenção de estações.',
    cor: '#0ea5e9'
  },
  {
    chave: 'administrativa',
    pai: null,
    nome: 'Administrativa',
    tipo: 'Divisão',
    descricao: 'Pessoas, finanças e rotinas administrativas.',
    cor: '#f59e0b'
  },
  {
    chave: 'rh',
    pai: 'administrativa',
    nome: 'Recursos Humanos',
    tipo: 'Setor',
    descricao: 'Recrutamento, benefícios e desenvolvimento de pessoas.',
    cor: '#ec4899'
  },
  {
    chave: 'financeiro',
    pai: 'administrativa',
    nome: 'Financeiro',
    tipo: 'Setor',
    descricao: 'Contas a pagar, receber e orçamento.',
    cor: '#14b8a6'
  }
];

const MISSOES = [
  { titulo: 'Migrar servidor de arquivos para SSD', descricao: 'Substituir os discos mecânicos do FS01 e validar desempenho do compartilhamento.', unidade: 'redes', coluna: 'Em andamento', prioridade: 'alta', responsavel: 'Equipe Manager', prazo: dayOffset(3), ordem: 0 },
  { titulo: 'Renovar certificado do portal interno', descricao: 'Certificado vence em breve; renovar e reinstalar no IIS.', unidade: 'sistemas', coluna: 'A fazer', prioridade: 'critica', responsavel: 'Marcos Lima', prazo: dayOffset(-2), ordem: 0 },
  { titulo: 'Configurar backup diário no NAS', descricao: 'Agendar rotina incremental às 23h e testar restauração de um arquivo.', unidade: 'redes', coluna: 'Em revisão', prioridade: 'alta', responsavel: 'Equipe Manager', prazo: dayOffset(1), ordem: 0 },
  { titulo: 'Padronizar imagem do Windows 11', descricao: 'Criar imagem base com pacotes de escritório e agentes de segurança.', unidade: 'suporte', coluna: 'A fazer', prioridade: 'media', responsavel: 'Ana Ribeiro', prazo: dayOffset(10), ordem: 1 },
  { titulo: 'Documentar VLANs do switch core', descricao: 'Registrar VLANs 10, 20, 30 e 40 no wiki de redes.', unidade: 'redes', coluna: 'Concluído', prioridade: 'media', responsavel: 'Equipe Manager', prazo: dayOffset(-5), ordem: 0 },
  { titulo: 'Revisar regras do firewall', descricao: 'Remover regras obsoletas e liberar apenas portas necessárias.', unidade: 'redes', coluna: 'Em andamento', prioridade: 'alta', responsavel: 'Equipe Manager', prazo: dayOffset(6), ordem: 1 }
];

const WIKI = [
  {
    titulo: 'Como restaurar backup do NAS',
    conteudo: '# Restauração de backup\n\nProcedimento para recuperar arquivos do NAS em caso de exclusão acidental.\n\n## Passos\n\n- Acessar o painel do NAS em `https://nas.local`\n- Abrir **Backup > Restauração**\n- Selecionar a data e a pasta desejada\n- Restaurar em uma pasta temporária antes de sobrescrever\n\n## Validação\n\n```bash\nls -lh /mnt/restore\n```\n\nSó liberar o acesso ao usuário após conferir os arquivos.',
    unidade: 'redes'
  },
  {
    titulo: 'Procedimento de abertura de chamado',
    conteudo: '# Abertura de chamado\n\nTodo atendimento deve ser registrado no suporte.\n\n## Prioridades\n\n- **Crítica**: sistema parado ou incidente de segurança\n- **Alta**: usuário impedido de trabalhar\n- **Média**: lentidão ou dúvida operacional\n- **Baixa**: solicitação sem urgência\n\n## Checklist\n\n- Confirmar patrimônio da máquina\n- Descrever o erro e anexar print\n- Informar o horário do ocorrido',
    unidade: 'suporte'
  }
];

const SCRIPTS = [
  {
    nome: 'backup-nas.sh',
    linguagem: 'Bash',
    descricao: 'Sincroniza a pasta de documentos com o NAS e registra o log da execução.',
    codigo: '#!/usr/bin/env bash\nset -euo pipefail\n\nORIGEM="/srv/dados"\nDESTINO="/mnt/nas/backup"\nLOG="/var/log/backup-nas.log"\n\nrsync -az --delete "$ORIGEM/" "$DESTINO/" >> "$LOG" 2>&1\necho "$(date -Iseconds) backup concluido" >> "$LOG"',
    unidade: 'redes'
  },
  {
    nome: 'limpar-temp.ps1',
    linguagem: 'PowerShell',
    descricao: 'Remove arquivos temporários e a pasta de cache do navegador nas estações.',
    codigo: '$alvos = @(\n  "$env:TEMP\\*",\n  "$env:LOCALAPPDATA\\Microsoft\\Windows\\INetCache\\*"\n)\n\nforeach ($alvo in $alvos) {\n  Remove-Item -Path $alvo -Recurse -Force -ErrorAction SilentlyContinue\n}\n\nWrite-Host "Limpeza concluida"',
    unidade: 'suporte'
  },
  {
    nome: 'inventario.py',
    linguagem: 'Python',
    descricao: 'Varre a faixa de rede e lista os hosts ativos para conferência de inventário.',
    codigo: 'import subprocess\n\nfaixa = "192.168.10."\nativos = []\n\nfor host in range(1, 255):\n    ip = f"{faixa}{host}"\n    resposta = subprocess.run(["ping", "-c", "1", "-W", "1", ip], capture_output=True)\n    if resposta.returncode == 0:\n        ativos.append(ip)\n\nprint("\\n".join(ativos))',
    unidade: 'redes'
  }
];

async function criarAdmin(client) {
  const nome = (process.env.ADMIN_NOME || '').trim() || 'Administrador';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD || '';

  if (!email) {
    const total = await client.query('SELECT count(*)::int AS total FROM usuarios');
    if (total.rows[0].total > 0) return { criado: false, email: null };
    falhar('ADMIN_EMAIL não definido.');
  }

  const existente = await client.query('SELECT id FROM usuarios WHERE lower(email) = $1', [email]);
  if (existente.rowCount > 0) return { criado: false, email };

  if (!senha) falhar('ADMIN_PASSWORD não definido. Defina uma senha com pelo menos 8 caracteres no .env.');
  if (senha.length < 8) falhar('ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.');

  await client.query(
    "INSERT INTO usuarios (nome, email, senha_hash, papel, papeis, ativo) VALUES ($1, $2, $3, 'admin', ARRAY['admin'], true)",
    [nome, email, hashSenha(senha)]
  );
  return { criado: true, email };
}

async function criarEmpresaExemplo(client, emailAdmin) {
  const total = await client.query('SELECT count(*)::int AS total FROM empresas');
  if (total.rows[0].total > 0) return false;

  const empresa = await client.query(
    'INSERT INTO empresas (nome, descricao, cor) VALUES ($1, $2, $3) RETURNING id',
    ['Departamento de Ciência e Tecnologia', 'Empresa de demonstração do Manager.', '#2563eb']
  );
  const empresaId = empresa.rows[0].id;

  for (let posicao = 0; posicao < COLUNAS.length; posicao += 1) {
    await client.query('INSERT INTO colunas (empresa_id, nome, cor, posicao) VALUES ($1, $2, $3, $4)', [
      empresaId,
      COLUNAS[posicao].nome,
      COLUNAS[posicao].cor,
      posicao
    ]);
  }

  const unidades = new Map();
  for (const unidade of UNIDADES) {
    const paiId = unidade.pai ? unidades.get(unidade.pai) : null;
    const criada = await client.query(
      'INSERT INTO unidades (empresa_id, pai_id, nome, tipo, descricao, cor) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [empresaId, paiId || null, unidade.nome, unidade.tipo, unidade.descricao, unidade.cor]
    );
    unidades.set(unidade.chave, criada.rows[0].id);
  }

  const colunas = await client.query('SELECT id, nome FROM colunas WHERE empresa_id = $1', [empresaId]);
  const colunasPorNome = new Map(colunas.rows.map((linha) => [linha.nome, linha.id]));

  for (const missao of MISSOES) {
    await client.query(
      'INSERT INTO missoes (empresa_id, unidade_id, coluna_id, titulo, descricao, prioridade, responsavel, prazo, ordem) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
      [
        empresaId,
        unidades.get(missao.unidade),
        colunasPorNome.get(missao.coluna),
        missao.titulo,
        missao.descricao,
        missao.prioridade,
        missao.responsavel,
        missao.prazo,
        missao.ordem
      ]
    );
  }

  for (const pagina of WIKI) {
    await client.query('INSERT INTO wiki (empresa_id, unidade_id, titulo, conteudo) VALUES ($1, $2, $3, $4)', [
      empresaId,
      unidades.get(pagina.unidade),
      pagina.titulo,
      pagina.conteudo
    ]);
  }

  for (const script of SCRIPTS) {
    await client.query(
      'INSERT INTO scripts (empresa_id, unidade_id, nome, linguagem, descricao, codigo) VALUES ($1, $2, $3, $4, $5, $6)',
      [empresaId, unidades.get(script.unidade), script.nome, script.linguagem, script.descricao, script.codigo]
    );
  }

  if (emailAdmin) {
    await client.query(
      "UPDATE usuarios SET empresa_id = $1, unidade_id = NULL, papel = 'admin', papeis = ARRAY['admin'] WHERE lower(email) = $2 AND empresa_id IS NULL",
      [empresaId, emailAdmin]
    );
  }

  return true;
}

async function resumo(client) {
  const contagens = await client.query(
    'SELECT (SELECT count(*)::int FROM empresas) AS empresas, (SELECT count(*)::int FROM unidades) AS unidades, (SELECT count(*)::int FROM colunas) AS colunas, (SELECT count(*)::int FROM usuarios) AS usuarios, (SELECT count(*)::int FROM missoes) AS missoes, (SELECT count(*)::int FROM wiki) AS wiki, (SELECT count(*)::int FROM scripts) AS scripts'
  );
  const admin = await client.query("SELECT email FROM usuarios WHERE papel = 'admin' ORDER BY criado_em LIMIT 1");
  return { ...contagens.rows[0], admin: admin.rows[0] ? admin.rows[0].email : '(nenhum)' };
}

async function main() {
  const schema = await readFile(path.join(raiz, 'db', 'schema.sql'), 'utf8');
  const client = await pool.connect();
  try {
    await client.query(schema);
    await client.query('BEGIN');
    const admin = await criarAdmin(client);
    const empresa = await criarEmpresaExemplo(client, admin.email);
    await client.query('COMMIT');
    const totais = await resumo(client);
    console.log('Banco preparado.');
    console.log('Admin: ' + totais.admin + (admin.criado ? ' (criado agora)' : ' (já existia)'));
    console.log('Empresa de exemplo criada nesta execução: ' + (empresa ? 'sim' : 'não'));
    console.log(
      'Totais: ' +
        totais.empresas +
        ' empresas, ' +
        totais.unidades +
        ' unidades, ' +
        totais.colunas +
        ' colunas, ' +
        totais.usuarios +
        ' usuários, ' +
        totais.missoes +
        ' missões, ' +
        totais.wiki +
        ' páginas de wiki, ' +
        totais.scripts +
        ' scripts.'
    );
  } catch (erro) {
    await client.query('ROLLBACK').catch(() => {});
    throw erro;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((erro) => {
  console.error('Erro: ' + (erro && erro.message ? erro.message : String(erro)));
  process.exit(1);
});
