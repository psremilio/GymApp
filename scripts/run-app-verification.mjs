import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const runnerPath = fileURLToPath(import.meta.url);
const distPath = path.join(root, 'dist');
const host = '127.0.0.1';
const READY_PREFIX = 'GYMAPP_SERVER_READY:';
const BROWSER_VERIFIERS = [
  'verify-custom-exercise-flow.mjs',
  'verify-onboarding-flow.mjs',
  'verify-planner-flow.mjs',
  'verify-food-logging.mjs',
  'verify-state-recovery-flow.mjs',
  'verify-daily-suggestion-flow.mjs',
  'verify-off-proxy-client.mjs',
  'verify-touch-targets.mjs',
  'verify-offline-shell.mjs',
];

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const fail = (message) => {
  throw new Error(message);
};

const npmInvocation = () => {
  if (process.platform !== 'win32') return { command: 'npm', prefixArgs: [] };

  const npmCliCandidates = [
    path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    process.env.APPDATA
      ? path.join(process.env.APPDATA, 'npm', 'node_modules', 'npm', 'bin', 'npm-cli.js')
      : null,
  ].filter(Boolean);
  const npmCli = npmCliCandidates.find((candidate) => existsSync(candidate));
  if (!npmCli) fail(`npm-cli.js wurde nicht gefunden (${npmCliCandidates.join(', ')}).`);
  return { command: process.execPath, prefixArgs: [npmCli] };
};

const runCommand = (command, args, { env = process.env, label = command } = {}) => new Promise((resolve, reject) => {
  const child = spawn(command, args, {
    cwd: root,
    env,
    shell: false,
    stdio: 'inherit',
    windowsHide: true,
  });

  child.once('error', reject);
  child.once('exit', (code, signal) => {
    if (code === 0) {
      resolve();
      return;
    }
    reject(new Error(`${label} ist fehlgeschlagen (exit=${code ?? 'null'}, signal=${signal ?? 'none'}).`));
  });
});

const resolveStaticFile = (requestUrl, staticRoot) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl || '/', `http://${host}`).pathname);
  } catch {
    return null;
  }

  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidate = path.resolve(staticRoot, requested);
  const rootPrefix = `${path.resolve(staticRoot)}${path.sep}`;
  if (candidate !== path.resolve(staticRoot) && !candidate.startsWith(rootPrefix)) return null;
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;

  const fallback = path.join(staticRoot, 'index.html');
  return existsSync(fallback) ? fallback : null;
};

const serveStaticBuild = async ({ staticRoot, port = 0 }) => {
  if (!existsSync(path.join(staticRoot, 'index.html'))) {
    fail(`Web-Export fehlt: ${path.join(staticRoot, 'index.html')}`);
  }

  const server = http.createServer((request, response) => {
    const filePath = resolveStaticFile(request.url, staticRoot);
    if (!filePath) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, {
      'cache-control': 'no-store',
      'content-type': contentType,
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(filePath)
      .on('error', () => {
        if (!response.headersSent) response.writeHead(500);
        response.end();
      })
      .pipe(response);
  });

  const closeServer = () => new Promise((resolve) => server.close(resolve));
  process.once('SIGTERM', async () => {
    await closeServer();
    process.exit(0);
  });
  process.once('SIGINT', async () => {
    await closeServer();
    process.exit(0);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') fail('Statischer Testserver hat keinen TCP-Port gemeldet.');
  console.log(`${READY_PREFIX}${address.port}`);
};

const startStaticServer = () => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [runnerPath, '--serve', distPath, '--port', '0'], {
    cwd: root,
    env: process.env,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let settled = false;
  let stdoutBuffer = '';
  let stderrBuffer = '';

  const rejectOnce = (error) => {
    if (settled) return;
    settled = true;
    reject(error);
  };

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    process.stdout.write(chunk);
    stdoutBuffer += chunk;
    const readyLine = stdoutBuffer.split(/\r?\n/).find((line) => line.startsWith(READY_PREFIX));
    if (!readyLine || settled) return;
    const port = Number.parseInt(readyLine.slice(READY_PREFIX.length), 10);
    if (!Number.isInteger(port) || port <= 0 || port === 8090) {
      rejectOnce(new Error(`Testserver meldet ungueltigen Port: ${readyLine}`));
      return;
    }
    settled = true;
    resolve({ child, port });
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
    stderrBuffer += chunk;
  });
  child.once('error', rejectOnce);
  child.once('exit', (code, signal) => {
    rejectOnce(new Error(`Eigener Testserver endete vor dem Healthcheck (exit=${code ?? 'null'}, signal=${signal ?? 'none'}). ${stderrBuffer.trim()}`));
  });

  setTimeout(() => {
    rejectOnce(new Error('Eigener Testserver meldete innerhalb von 15 Sekunden keinen Port.'));
  }, 15_000).unref();
});

const waitForHealth = async (url, timeoutMs = 20_000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (response.ok && (await response.text()).includes('<html')) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  fail(`Healthcheck fuer ${url} fehlgeschlagen: ${lastError?.message || 'unbekannt'}`);
};

const stopOwnedChild = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill('SIGTERM');
  const graceful = await Promise.race([
    exited.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 5_000)),
  ]);
  if (!graceful && child.exitCode === null && child.signalCode === null) {
    child.kill('SIGKILL');
    await exited;
  }
};

const runVerification = async ({ skipExport = false, verifiers = BROWSER_VERIFIERS } = {}) => {
  if (!skipExport) {
    const npm = npmInvocation();
    await runCommand(npm.command, [...npm.prefixArgs, 'run', 'export:web'], { label: 'npm run export:web' });
  } else if (!existsSync(path.join(distPath, 'index.html'))) {
    fail('`--skip-export` wurde verwendet, aber dist/index.html fehlt.');
  }

  let serverChild = null;
  try {
    const server = await startStaticServer();
    serverChild = server.child;
    const appUrl = `http://${host}:${server.port}`;
    await waitForHealth(`${appUrl}/`);

    const verifierEnv = {
      ...process.env,
      GYMAPP_URL: appUrl,
      GYM_APP_URL: appUrl,
    };
    for (const verifier of verifiers) {
      console.log(`\n=== ${verifier} @ ${appUrl} ===`);
      await runCommand(process.execPath, [path.join(root, 'scripts', verifier)], {
        env: verifierEnv,
        label: verifier,
      });
    }

    console.log(JSON.stringify({
      ok: true,
      appUrl,
      port: server.port,
      checked: verifiers,
    }, null, 2));
  } finally {
    await stopOwnedChild(serverChild);
  }
};

if (process.argv[2] === '--serve') {
  const staticRoot = path.resolve(process.argv[3] || distPath);
  const portFlagIndex = process.argv.indexOf('--port');
  const port = portFlagIndex >= 0 ? Number.parseInt(process.argv[portFlagIndex + 1], 10) : 0;
  await serveStaticBuild({ staticRoot, port: Number.isInteger(port) ? port : 0 });
} else {
  const onlyIndex = process.argv.indexOf('--only');
  const onlyVerifier = onlyIndex >= 0 ? process.argv[onlyIndex + 1] : null;
  const selectedVerifiers = onlyVerifier ? BROWSER_VERIFIERS.filter((name) => name === onlyVerifier) : BROWSER_VERIFIERS;
  if (onlyVerifier && selectedVerifiers.length === 0) {
    fail(`Unbekannter Browser-Verifier: ${onlyVerifier}`);
  }
  runVerification({
    skipExport: process.argv.includes('--skip-export'),
    verifiers: selectedVerifiers,
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
