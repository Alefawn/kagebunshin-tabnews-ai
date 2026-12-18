CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF to_regclass('public.divisoes') IS NOT NULL OR to_regclass('public.secoes') IS NOT NULL THEN
    RAISE EXCEPTION 'Banco com o esquema antigo (divisoes/secoes). Recrie o banco: docker compose down -v && npm run db:up && npm run db:setup';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  cor text NOT NULL DEFAULT '#2563eb',
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS unidades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  pai_id uuid NULL REFERENCES unidades(id) ON DELETE RESTRICT,
  nome text NOT NULL,
  tipo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  cor text NOT NULL DEFAULT '#2563eb',
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS unidades_empresa ON unidades (empresa_id);
CREATE INDEX IF NOT EXISTS unidades_pai ON unidades (pai_id);

CREATE TABLE IF NOT EXISTS usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL,
  senha_hash text NULL,
  google_id text UNIQUE NULL,
  papel text NOT NULL CHECK (papel IN ('admin', 'chefe', 'lider', 'usuario')),
  empresa_id uuid NULL REFERENCES empresas(id) ON DELETE CASCADE,
  unidade_id uuid NULL REFERENCES unidades(id) ON DELETE SET NULL,
  cargo text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_lower ON usuarios (lower(email));
CREATE INDEX IF NOT EXISTS usuarios_empresa ON usuarios (empresa_id);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS papeis text[] NOT NULL DEFAULT '{}';

UPDATE usuarios SET papeis = ARRAY[papel] WHERE cardinality(papeis) = 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'usuarios_papeis_validos') THEN
    ALTER TABLE usuarios ADD CONSTRAINT usuarios_papeis_validos
      CHECK (papeis <@ ARRAY['admin', 'chefe', 'lider', 'usuario']::text[] AND cardinality(papeis) > 0);
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS sessoes (
  id text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em timestamptz NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessoes_usuario ON sessoes (usuario_id);

CREATE TABLE IF NOT EXISTS colunas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  cor text NOT NULL DEFAULT '#64748b',
  posicao int NOT NULL
);

CREATE INDEX IF NOT EXISTS colunas_empresa_posicao ON colunas (empresa_id, posicao);

CREATE TABLE IF NOT EXISTS missoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  unidade_id uuid NULL REFERENCES unidades(id) ON DELETE SET NULL,
  coluna_id uuid NOT NULL REFERENCES colunas(id) ON DELETE RESTRICT,
  titulo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  prioridade text NOT NULL CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
  responsavel text NOT NULL DEFAULT '',
  prazo date NULL,
  ordem int NOT NULL DEFAULT 0,
  criado_por uuid NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS missoes_empresa ON missoes (empresa_id);
CREATE INDEX IF NOT EXISTS missoes_coluna ON missoes (coluna_id, ordem);

CREATE TABLE IF NOT EXISTS wiki (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  unidade_id uuid NULL REFERENCES unidades(id) ON DELETE SET NULL,
  titulo text NOT NULL,
  conteudo text NOT NULL DEFAULT '',
  criado_por uuid NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wiki_empresa ON wiki (empresa_id);

CREATE TABLE IF NOT EXISTS scripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  unidade_id uuid NULL REFERENCES unidades(id) ON DELETE SET NULL,
  nome text NOT NULL,
  linguagem text NOT NULL DEFAULT 'Outro',
  descricao text NOT NULL DEFAULT '',
  codigo text NOT NULL DEFAULT '',
  criado_por uuid NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scripts_empresa ON scripts (empresa_id);
