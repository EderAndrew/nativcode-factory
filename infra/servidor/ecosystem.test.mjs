// Testes de infra/servidor/ecosystem.config.cjs (spec 005, T013; achado da T017).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { apps } = require("./ecosystem.config.cjs");
const SERVIDOR = path.join(import.meta.dirname, "../../apps/site/api/src/servidor.ts");

test("um único app nativcode-site-api, em fork, a partir da versão no ar", () => {
  assert.equal(apps.length, 1);
  const [app] = apps;
  assert.equal(app.name, "nativcode-site-api");
  assert.equal(app.exec_mode, "fork");
  assert.equal(app.instances, 1);
  assert.equal(app.cwd, "/srv/nativcode/site-api/current");
  assert.equal(app.max_memory_restart, "200M");
  assert.deepEqual(app.env, { NODE_ENV: "production" });
});

test("o Node da conta roda o servidor diretamente (import.meta.main verdadeiro)", () => {
  // O servidor só escuta quando é o programa principal. Com `interpreter: node`, o pm2
  // carrega o arquivo por dentro do próprio processo: import.meta.main fica falso e o
  // serviço fica "online" sem nunca abrir a porta (medido em produção e com o pm2 7.1.3).
  assert.match(fs.readFileSync(SERVIDOR, "utf8"), /if \(import\.meta\.main\) principal\(\);/);

  const [app] = apps;
  assert.equal(app.interpreter, "none");
  assert.equal(app.script, "/opt/nativcode/node/bin/node");
  assert.deepEqual(app.args, ["--env-file=/etc/nativcode/site-api.env", "src/servidor.ts"]);
  assert.equal(app.node_args, undefined);
});
