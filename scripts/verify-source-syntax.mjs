// Parst alle App-Quelldateien mit Babel (wie Metro), damit Syntaxfehler schon im statischen Lauf auffallen.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseSync } = require('@babel/core');
const root = process.cwd();
const files = ['App.js', 'index.js', ...fs.readdirSync(path.join(root, 'src'), { recursive: true })
  .filter((file) => file.endsWith('.js'))
  .map((file) => path.join('src', file))];
const failures = [];
for (const file of files) {
  try {
    parseSync(fs.readFileSync(path.join(root, file), 'utf8'), {
      filename: file, babelrc: false, configFile: false, presets: [require.resolve('babel-preset-expo')],
    });
  } catch (error) {
    failures.push(`${file}: ${error.message.split('\n')[0]}`);
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, parsedFiles: files.length }, null, 2));
