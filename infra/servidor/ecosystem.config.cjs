// pm2 da conta `nativcode` (spec 005, research §5 e §7; ADR 0008).
// Instalar em /home/nativcode/ecosystem.config.cjs (dono nativcode, 644).
//
// O pm2 executa o próprio Node da conta como programa (`interpreter: "none"`), com o
// servidor como argumento. Com `interpreter: node`, o pm2 carregaria o arquivo por dentro
// do processo dele: `import.meta.main` ficaria falso e o serviço ficaria "online" sem
// nunca abrir a porta (achado da primeira publicação, spec 005 T017).
//
// Os caminhos passam pelo link `current`: a cada (re)início o Node abre a versão no ar.
// As variáveis (destino, SMTP, origem, porta) vêm só do arquivo de ambiente
// /etc/nativcode/site-api.env (root:nativcode, 640), fora de qualquer versão.
module.exports = {
  apps: [
    {
      name: "nativcode-site-api",
      cwd: "/srv/nativcode/site-api/current",
      script: "/opt/nativcode/node/bin/node",
      args: ["--env-file=/etc/nativcode/site-api.env", "src/servidor.ts"],
      interpreter: "none",
      // Um processo só: os limites por origem ficam na memória dele (ADR 0007).
      exec_mode: "fork",
      instances: 1,
      env: { NODE_ENV: "production" },
      max_memory_restart: "200M",
    },
  ],
};
