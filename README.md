# eslint-plugin-boolean-trap

[![npm](https://img.shields.io/npm/v/eslint-plugin-boolean-trap.svg)](https://www.npmjs.com/package/eslint-plugin-boolean-trap)
[![CI](https://github.com/acus9345/eslint-plugin-boolean-trap/actions/workflows/ci.yml/badge.svg)](https://github.com/acus9345/eslint-plugin-boolean-trap/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/eslint-plugin-boolean-trap.svg)](./LICENSE)

ESLint rules that catch the **boolean trap**: bare `true` / `false` arguments that make call sites unreadable.

```js
el.addEventListener('click', onClick, true); // what does true mean here?
render(data, false, true); // and which one is which?
```

```js
el.addEventListener('click', onClick, { capture: true }); // ✅ obvious
render(data, { animate: false, force: true }); // ✅ obvious
render(data, /* animate= */ false, /* force= */ true); // ✅ labeled
```

Works with ESLint 9 and 10 (flat config), JavaScript and TypeScript.

## Install

```sh
npm install --save-dev eslint-plugin-boolean-trap
```

## Usage

```js
// eslint.config.js
import booleanTrap from 'eslint-plugin-boolean-trap';

export default [
  booleanTrap.configs.recommended,
];
```

Or pick rules yourself:

```js
import booleanTrap from 'eslint-plugin-boolean-trap';

export default [
  {
    plugins: { 'boolean-trap': booleanTrap },
    rules: {
      'boolean-trap/no-boolean-literal-args': ['error', { ignoreFunctions: ['classList.toggle'] }],
      'boolean-trap/no-boolean-params': 'warn',
    },
  },
];
```

For TypeScript files, use [`typescript-eslint`](https://typescript-eslint.io/)'s parser as usual. `no-boolean-params` then also reads `boolean` type annotations.

## Rules

| Rule | Description | recommended | strict |
| --- | --- | :-: | :-: |
| [`no-boolean-literal-args`](./docs/rules/no-boolean-literal-args.md) | Disallow passing boolean literals as positional arguments | ✅ | ✅ |
| [`no-boolean-params`](./docs/rules/no-boolean-params.md) | Disallow positional boolean parameters in function signatures | ✅ | ✅ |

## Configs

| Config | What it does |
| --- | --- |
| `recommended` | Both rules as errors. Single-argument calls like `setVisible(true)` and single-parameter functions are allowed. |
| `strict` | Both rules as errors, and single-argument calls and single-parameter functions are reported too. |

## Tests and assertions

Assertion libraries often take booleans positionally (`assert.equal(actual, true)`). Ignore them by name, or relax the rule for test files:

```js
export default [
  booleanTrap.configs.recommended,
  {
    files: ['**/*.test.*'],
    rules: {
      'boolean-trap/no-boolean-literal-args': ['error', { ignoreFunctions: ['assert.*', 't.*'] }],
    },
  },
];
```

## Why

A positional boolean hides its meaning at every call site. To understand `fetchUser(id, true, false)` you have to open the function definition. Options objects, named constants or separate functions (`insert` / `upsert` instead of `save(item, overwrite)`) make the intent readable where the call happens.

## License

[MIT](./LICENSE) © acus9345
