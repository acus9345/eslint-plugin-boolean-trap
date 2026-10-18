import { createRequire } from 'node:module';
import noBooleanLiteralArgs from './rules/no-boolean-literal-args.js';
import noBooleanParams from './rules/no-boolean-params.js';

const { name, version } = createRequire(import.meta.url)('../package.json');

const plugin = {
  meta: { name, version, namespace: 'boolean-trap' },
  rules: {
    'no-boolean-literal-args': noBooleanLiteralArgs,
    'no-boolean-params': noBooleanParams,
  },
  configs: /** @type {Record<string, import('eslint').Linter.Config>} */ ({}),
};

Object.assign(plugin.configs, {
  recommended: {
    name: 'boolean-trap/recommended',
    plugins: { 'boolean-trap': plugin },
    rules: {
      'boolean-trap/no-boolean-literal-args': 'error',
      'boolean-trap/no-boolean-params': 'error',
    },
  },
  strict: {
    name: 'boolean-trap/strict',
    plugins: { 'boolean-trap': plugin },
    rules: {
      'boolean-trap/no-boolean-literal-args': ['error', { allowSingleArgument: false }],
      'boolean-trap/no-boolean-params': ['error', { allowSingleParameter: false }],
    },
  },
});

export default plugin;
