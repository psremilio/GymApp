// Laedt App-Logikmodule (src/logic) in Node: Babel-CommonJS-Transform plus Mocks fuer react-native und AsyncStorage.
import fs from 'node:fs';
import Module, { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');
const commonJsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs');
const root = process.cwd();
const srcRoot = path.join(root, 'src');

export const memoryStorage = () => {
  const data = new Map();
  return {
    data,
    failWrites: false,
    async getItem(key) { return data.has(key) ? data.get(key) : null; },
    async setItem(key, value) {
      if (this.failWrites) throw new Error(`write rejected: ${key}`);
      data.set(key, String(value));
    },
    async removeItem(key) { data.delete(key); },
  };
};

let storage = memoryStorage();
export const setStorage = (next) => { storage = next; };
export const getStorage = () => storage;

const reactNativeMock = {
  Platform: { OS: 'web', select: (options) => options.web ?? options.default },
  Alert: { alert: () => {} },
  Appearance: { getColorScheme: () => 'dark', addChangeListener: () => ({ remove() {} }) },
  StyleSheet: { create: (styles) => styles, hairlineWidth: 1 },
};

const originalLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (request === '@react-native-async-storage/async-storage') return { __esModule: true, default: storage, ...storage };
  if (request === 'react-native') return reactNativeMock;
  return originalLoad.call(this, request, parent, isMain);
};

const originalJs = Module._extensions['.js'];
Module._extensions['.js'] = (module, filename) => {
  if (!path.resolve(filename).startsWith(srcRoot + path.sep)) {
    originalJs(module, filename);
    return;
  }
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), {
    babelrc: false, configFile: false, filename, plugins: [commonJsPlugin], sourceType: 'module',
  });
  module._compile(code, filename);
};

export const loadLogic = (relative) => require(path.join(srcRoot, 'logic', relative));
