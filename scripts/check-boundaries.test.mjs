// Testes da verificação de fronteiras (FR-013). Cada caso cria um workspace fictício em
// diretório temporário, executa o script com esse diretório como cwd e confere o
// resultado. Nada é versionado como aplicação de exemplo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-boundaries.mjs', import.meta.url));

/** Cria um workspace temporário. `files` mapeia caminhos relativos (com `/`) a conteúdo. */
async function workspace(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), 'check-boundaries-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const all = { 'package.json': { name: 'raiz-ficticia', private: true }, ...files };
  for (const [relative, content] of Object.entries(all)) {
    const file = path.join(root, ...relative.split('/'));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  }
  return root;
}

function run(root) {
  const result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

const pkg = (name, dependencies = {}) => ({ name, version: '0.0.0', private: true, dependencies });

function assertFails(root, type) {
  const { status, output } = run(root);
  assert.equal(status, 1, `esperava saída 1; saída:\n${output}`);
  assert.match(output, new RegExp(type), `esperava violação "${type}"; saída:\n${output}`);
}

function assertPasses(root) {
  const { status, output } = run(root);
  assert.equal(status, 0, `esperava saída 0; saída:\n${output}`);
}

// --- Casos que devem passar -------------------------------------------------------------

test('aceita dois produtos válidos e independentes', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web', { '@nativcode/alfa-core': 'workspace:*' }),
    'packages/products/alfa/core/package.json': pkg('@nativcode/alfa-core'),
    'apps/beta/web/package.json': pkg('@nativcode/beta-web', { '@nativcode/beta-core': 'workspace:*' }),
    'packages/products/beta/core/package.json': pkg('@nativcode/beta-core'),
  });
  assertPasses(root);
});

test('aceita aplicação → shared e aplicação → próprio módulo', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web', {
      '@nativcode/shared-ui': 'workspace:*',
      '@nativcode/alfa-core': 'workspace:^',
    }),
    'apps/alfa/web/src/index.ts': "import { a } from './util';\nimport ui from '@nativcode/shared-ui';\n",
    'apps/alfa/web/src/util.ts': 'export const a = 1;\n',
    'packages/products/alfa/core/package.json': pkg('@nativcode/alfa-core', { '@nativcode/shared-ui': 'workspace:*' }),
    'packages/shared/ui/package.json': pkg('@nativcode/shared-ui', { '@nativcode/eslint-config': 'workspace:*' }),
    'packages/shared/eslint-config/package.json': pkg('@nativcode/eslint-config'),
  });
  assertPasses(root);
});

test('aceita devDependency entre aplicações do mesmo produto (testes)', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': {
      ...pkg('@nativcode/alfa-web'),
      devDependencies: { '@nativcode/alfa-api': 'workspace:*' },
    },
    'apps/alfa/api/package.json': pkg('@nativcode/alfa-api'),
  });
  assertPasses(root);
});

// --- Casos que devem falhar -------------------------------------------------------------

test('rejeita aplicação → módulo de outro produto', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web', { '@nativcode/beta-core': 'workspace:*' }),
    'packages/products/beta/core/package.json': pkg('@nativcode/beta-core'),
  });
  assertFails(root, 'dependencia-proibida');
});

test('rejeita aplicação → aplicação', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web', { '@nativcode/alfa-api': 'workspace:*' }),
    'apps/alfa/api/package.json': pkg('@nativcode/alfa-api'),
  });
  assertFails(root, 'dependencia-proibida');
});

test('rejeita devDependency de aplicação → aplicação de outro produto', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': {
      ...pkg('@nativcode/alfa-web'),
      devDependencies: { '@nativcode/beta-api': 'workspace:*' },
    },
    'apps/beta/api/package.json': pkg('@nativcode/beta-api'),
  });
  assertFails(root, 'dependencia-proibida');
});

test('rejeita módulo → aplicação', async (t) => {
  const root = await workspace(t, {
    'packages/products/alfa/core/package.json': pkg('@nativcode/alfa-core', { '@nativcode/alfa-web': 'workspace:*' }),
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web'),
  });
  assertFails(root, 'dependencia-proibida');
});

test('rejeita shared → produto', async (t) => {
  const root = await workspace(t, {
    'packages/shared/ui/package.json': pkg('@nativcode/shared-ui', { '@nativcode/alfa-core': 'workspace:*' }),
    'packages/products/alfa/core/package.json': pkg('@nativcode/alfa-core'),
  });
  assertFails(root, 'dependencia-proibida');
});

test('rejeita dependência interna sem workspace:', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': {
      ...pkg('@nativcode/alfa-web'),
      devDependencies: { '@nativcode/shared-ui': '1.0.0' },
    },
    'packages/shared/ui/package.json': pkg('@nativcode/shared-ui'),
  });
  assertFails(root, 'protocolo-workspace');
});

test('rejeita ciclo entre pacotes', async (t) => {
  const root = await workspace(t, {
    'packages/shared/a/package.json': pkg('@nativcode/shared-a', { '@nativcode/shared-b': 'workspace:*' }),
    'packages/shared/b/package.json': pkg('@nativcode/shared-b', { '@nativcode/shared-a': 'workspace:*' }),
  });
  assertFails(root, 'ciclo');
});

test('rejeita import relativo para fora do pacote', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/web/package.json': pkg('@nativcode/alfa-web'),
    'apps/alfa/web/src/index.ts': "import { segredo } from '../../../beta/web/src/index';\n",
    'apps/beta/web/package.json': pkg('@nativcode/beta-web'),
    'apps/beta/web/src/index.ts': 'export const segredo = 1;\n',
  });
  assertFails(root, 'import-relativo-externo');
});

test('rejeita package.json fora das localizações válidas', async (t) => {
  const root = await workspace(t, {
    'apps/alfa/package.json': pkg('@nativcode/alfa'),
  });
  assertFails(root, 'localizacao-invalida');
});

test('rejeita nome duplicado', async (t) => {
  const root = await workspace(t, {
    'packages/shared/a/package.json': pkg('@nativcode/shared-a'),
    'packages/shared/b/package.json': pkg('@nativcode/shared-a'),
  });
  assertFails(root, 'nome-duplicado');
});

test('rejeita nome fora do escopo @nativcode/', async (t) => {
  const root = await workspace(t, {
    'packages/shared/a/package.json': pkg('shared-a'),
  });
  assertFails(root, 'nome-fora-do-escopo');
});
