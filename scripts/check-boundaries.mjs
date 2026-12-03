// Verificação de fronteiras entre produtos (FR-013; plan.md "Verificação de fronteiras";
// research.md §6). Só módulos nativos do Node, sem argumentos e sem rede. A raiz do
// repositório é o diretório atual (process.cwd()).
//
// Saída 0: nenhuma violação. Saída 1: lista de violações (pacote | tipo | detalhe).
//
// Limitações: imports dinâmicos construídos em runtime não são detectados; imports de
// pacotes não declarados dependem do isolamento do pnpm.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const SCOPE = '@nativcode/';
const SKIPPED_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage']);
const SOURCE_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts']);
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];

const violations = [];
const report = (pkg, type, detail) => violations.push({ pkg, type, detail });

/** Caminho relativo à raiz, sempre com `/` (mesma saída em qualquer sistema). */
const display = (absolute) => path.relative(root, absolute).split(path.sep).join('/') || '.';

/** Percorre diretórios, ignorando ocultos (.git, .turbo, ...) e saídas geradas. */
function walk(dir, onFile) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIPPED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, onFile);
    else if (entry.isFile()) onFile(full);
  }
}

/** Classifica o diretório de um pacote pela localização relativa à raiz. */
function classify(dir) {
  const parts = path.relative(root, dir).split(path.sep).filter(Boolean);
  if (parts.length === 0) return { kind: 'raiz' };
  if (parts.length === 3 && parts[0] === 'apps') return { kind: 'aplicacao', product: parts[1] };
  if (parts.length === 3 && parts[0] === 'packages' && parts[1] === 'shared') return { kind: 'shared' };
  if (parts.length === 4 && parts[0] === 'packages' && parts[1] === 'products') {
    return { kind: 'modulo', product: parts[2] };
  }
  return { kind: 'invalido' };
}

// 1. Localização, nome e leitura de cada package.json.
const manifests = [];
walk(root, (file) => {
  if (path.basename(file) === 'package.json') manifests.push(file);
});

const packages = [];
const byName = new Map();
for (const file of manifests.sort()) {
  const dir = path.dirname(file);
  const location = classify(dir);
  if (location.kind === 'raiz') continue;
  const label = display(dir);
  if (location.kind === 'invalido') {
    report(label, 'localizacao-invalida', `${display(file)} fora de apps/<produto>/<app>, packages/products/<produto>/<modulo> ou packages/shared/<nome>`);
    continue;
  }
  let json;
  try {
    json = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    report(label, 'package-json-invalido', `${display(file)}: ${error.message}`);
    continue;
  }
  const name = typeof json.name === 'string' ? json.name : '';
  if (!name.startsWith(SCOPE) || name.length === SCOPE.length) {
    report(label, 'nome-fora-do-escopo', `nome "${name}" não usa o escopo ${SCOPE}`);
  }
  if (byName.has(name)) {
    report(label, 'nome-duplicado', `"${name}" também é usado por ${byName.get(name).label}`);
    continue;
  }
  const pkg = { name, label, dir, json, ...location };
  byName.set(name, pkg);
  packages.push(pkg);
}

// 2. Dependências internas: protocolo workspace: e matriz de fronteiras.
// Exceção: uma aplicação pode ter em devDependencies outra aplicação do mesmo produto, para
// os testes subirem as duas juntas (ex.: E2E do site com o serviço de envio, spec 004).
function forbiddenReason(from, to, field) {
  if (to.kind === 'aplicacao') {
    const sameProductDev =
      field === 'devDependencies' && from.kind === 'aplicacao' && from.product === to.product;
    if (!sameProductDev) return 'nenhum pacote pode depender de uma aplicação';
  }
  if (from.kind === 'shared' && to.kind !== 'shared') return 'shared só pode depender de shared';
  if (to.kind === 'modulo' && to.product !== from.product) {
    return `produto "${from.product}" não pode depender do produto "${to.product}"`;
  }
  return null;
}

const graph = new Map();
for (const pkg of packages) {
  const edges = new Set();
  for (const field of DEPENDENCY_FIELDS) {
    for (const [dependency, spec] of Object.entries(pkg.json[field] ?? {})) {
      const target = byName.get(dependency);
      if (!target) continue;
      edges.add(target.name);
      if (typeof spec !== 'string' || !spec.startsWith('workspace:')) {
        report(pkg.name, 'protocolo-workspace', `${field}.${dependency} = "${spec}"; use "workspace:"`);
      }
      const reason = forbiddenReason(pkg, target, field);
      if (reason) report(pkg.name, 'dependencia-proibida', `${field}.${dependency}: ${reason}`);
    }
  }
  graph.set(pkg.name, edges);
}

// 3. Ciclos entre pacotes do workspace (DFS; cada ciclo é reportado uma vez).
const state = new Map(); // 1 = em visita, 2 = concluído
const seenCycles = new Set();
function visit(name, stack) {
  state.set(name, 1);
  stack.push(name);
  for (const next of graph.get(name) ?? []) {
    if (state.get(next) === 1) {
      const cycle = stack.slice(stack.indexOf(next));
      const key = [...cycle].sort().join('|');
      if (!seenCycles.has(key)) {
        seenCycles.add(key);
        report(next, 'ciclo', [...cycle, next].join(' → '));
      }
    } else if (!state.has(next)) {
      visit(next, stack);
    }
  }
  stack.pop();
  state.set(name, 2);
}
for (const name of [...graph.keys()].sort()) if (!state.has(name)) visit(name, []);

// 4. Imports relativos que saem do diretório do pacote.
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bexport\s+\*\s+from\s*)['"](\.{1,2}(?:\/[^'"]*)?)['"]/g;
for (const pkg of packages) {
  walk(pkg.dir, (file) => {
    if (!SOURCE_EXTENSIONS.has(path.extname(file))) return;
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(SPECIFIER)) {
      const target = path.resolve(path.dirname(file), match[1]);
      const inside = path.relative(pkg.dir, target);
      if (inside === '..' || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside)) {
        report(pkg.name, 'import-relativo-externo', `${display(file)} importa "${match[1]}"`);
      }
    }
  });
}

// Resultado.
if (violations.length === 0) {
  console.log(`check-boundaries: ${packages.length} pacote(s) verificado(s), nenhuma violação.`);
  process.exit(0);
}
console.error(`check-boundaries: ${violations.length} violação(ões) encontrada(s):`);
for (const { pkg, type, detail } of violations) console.error(`  ${pkg} | ${type} | ${detail}`);
process.exit(1);
