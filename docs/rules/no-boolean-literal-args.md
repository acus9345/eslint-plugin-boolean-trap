# boolean-trap/no-boolean-literal-args

Disallow passing boolean literals as positional arguments.

✅ Enabled in the `recommended` and `strict` configs.

## Rule details

A bare `true` or `false` in a call tells the reader nothing:

```js
el.addEventListener('click', onClick, true); // true = useCapture? once? passive?
render(data, false, true); // which one is which?
new Widget(parent, true);
```

This rule reports each boolean literal passed positionally to a function call or `new` expression.

Examples of **incorrect** code:

```js
/* eslint boolean-trap/no-boolean-literal-args: "error" */

el.addEventListener('click', onClick, true);
render(data, false, true);
new Widget(parent, true);
this.store.save(item, false);
```

Examples of **correct** code:

```js
/* eslint boolean-trap/no-boolean-literal-args: "error" */

el.addEventListener('click', onClick, { capture: true });
render(data, { animate: false, force: true });

const OVERWRITE = true;
save(item, OVERWRITE);

// Labeled arguments (Chromium / Java-style comments) are fine
render(data, /* animate= */ false, /* force= */ true);
save(
  item,
  true, // overwrite
);

// A single argument is usually clear from the function name
setVisible(true);
expect(value).toBe(false);
```

## Options

```js
'boolean-trap/no-boolean-literal-args': ['error', {
  allowSingleArgument: true,
  allowLabeledArguments: true,
  ignoreFunctions: [],
}]
```

### `allowSingleArgument`

Default `true`. Calls with exactly one argument, such as `setVisible(true)` or `toBe(false)`, are allowed.
Set to `false` (as the `strict` config does) to report them too: `repaint(false)` is still a trap.

### `allowLabeledArguments`

Default `true`. A comment directly before or after the literal, or a `//` comment after its trailing comma on the same line, counts as a label and silences the report.

### `ignoreFunctions`

Default `[]`. Names of functions whose boolean arguments are allowed. `*` matches any characters except `.`.
A pattern matches the full call name or any trailing part of it, so `toggle` and `classList.toggle` both cover `el.classList.toggle(...)`, and `assert.*` covers `assert.equal(...)`.

```js
'boolean-trap/no-boolean-literal-args': ['error', {
  ignoreFunctions: ['assert.*', 'classList.toggle', 'set*'],
}]
```

## When not to use it

If your code base relies heavily on a third-party API with positional boolean flags that you cannot change, add those functions to `ignoreFunctions` instead of turning the rule off.
