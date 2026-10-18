# boolean-trap/no-boolean-params

Disallow positional boolean parameters in function signatures.

✅ Enabled in the `recommended` and `strict` configs.

## Rule details

[`no-boolean-literal-args`](./no-boolean-literal-args.md) catches the boolean trap at the call site. This rule catches it where it is created: a function that takes a positional boolean forces every caller to write `true` or `false` with no hint of meaning.

A parameter counts as a positional boolean when it:

- has a boolean default value: `function load(url, cache = true)`
- has a TypeScript `boolean` annotation, including `boolean | undefined` and `true | false | null`: `function load(url: string, cache?: boolean)`
- is a TypeScript parameter property typed `boolean`: `constructor(private strict: boolean)`

It checks function declarations, expressions, arrow functions, class and object methods, `declare function` signatures, abstract methods and interface method signatures.
Destructured parameters are never reported, since an options object is the recommended fix. Setters, the TypeScript `this` parameter and function type aliases are ignored.

Examples of **incorrect** code:

```ts
/* eslint boolean-trap/no-boolean-params: "error" */

function load(url, cache = true) {}

class Store {
  save(item: Item, overwrite: boolean) {}
}

interface Api {
  fetch(url: string, force?: boolean): Promise<Response>;
}
```

Examples of **correct** code:

```ts
/* eslint boolean-trap/no-boolean-params: "error" */

function load(url, { cache = true } = {}) {}

class Store {
  save(item: Item, options: { overwrite: boolean }) {}
  // or two well-named methods
  insert(item: Item) {}
  upsert(item: Item) {}
}

// One boolean parameter is allowed by default
function setVisible(visible: boolean) {}
```

## Options

```js
'boolean-trap/no-boolean-params': ['error', {
  allowSingleParameter: true,
  ignoreFunctions: [],
}]
```

### `allowSingleParameter`

Default `true`. Functions whose only parameter is a boolean, such as `setVisible(visible)`, are allowed.
Set to `false` (as the `strict` config does) to report them too.

### `ignoreFunctions`

Default `[]`. Function or method names to skip. `*` matches any characters except `.`, so `legacy*` skips `legacyLoad` and `legacySave`.
A pattern matches the full name or any trailing part of it, so `run` and `exports.run` both cover `module.exports.run = function (...) {}`.

## When not to use it

When you implement an interface defined elsewhere (a framework callback, a DOM API shim) you may have to accept positional booleans. Use `ignoreFunctions` or an inline disable comment for those.
