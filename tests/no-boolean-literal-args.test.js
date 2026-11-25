import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import * as tsParser from '@typescript-eslint/parser';
import rule from '../src/rules/no-boolean-literal-args.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();
const tsRuleTester = new RuleTester({ languageOptions: { parser: tsParser } });

const error = (value, position, callee, extra = {}) => ({
  messageId: 'positionalBoolean',
  data: { value, position, callee },
  ...extra,
});

ruleTester.run('no-boolean-literal-args', rule, {
  valid: [
    'save(data, { overwrite: true })',
    'setVisible(true)',
    'expect(value).toBe(false)',
    'new Toggle(true)',
    'const OVERWRITE = true; save(data, OVERWRITE)',
    'save(data, !force)',
    'save(data, "true")',
    'save(data, 1)',
    'save(...flags)',
    'save()',
    'save(data, /* overwrite= */ true)',
    'save(data, /* overwrite */ true, /* backup */ false)',
    'save(data, true /* overwrite */)',
    'save(\n  data,\n  true, // overwrite\n  "x",\n)',
    'save(\n  data,\n  // overwrite\n  true,\n)',
    'save(data, /* overwrite= */ (true))',
    'save(data, (true) /* overwrite= */)',
    'save(\n  data,\n  (true), // overwrite\n  "x",\n)',
    {
      code: 'el.addEventListener("click", onClick, true)',
      options: [{ ignoreFunctions: ['addEventListener'] }],
    },
    {
      code: 'assert.equal(actual, true)',
      options: [{ ignoreFunctions: ['assert.*'] }],
    },
    {
      code: 'el.classList.toggle("open", false)',
      options: [{ ignoreFunctions: ['classList.toggle'] }],
    },
    {
      code: 'setItemEnabled(id, true)',
      options: [{ ignoreFunctions: ['set*'] }],
    },
    {
      code: 'getList().toggle("open", true)',
      options: [{ ignoreFunctions: ['toggle'] }],
    },
  ],
  invalid: [
    {
      code: 'el.addEventListener("click", onClick, true)',
      errors: [error('true', '3rd', '`el.addEventListener`', { line: 1, column: 39, endColumn: 43 })],
    },
    {
      code: 'render(data, false, true)',
      errors: [error('false', '2nd', '`render`', { column: 14 }), error('true', '3rd', '`render`', { column: 21 })],
    },
    {
      code: 'new Widget(parent, true)',
      errors: [error('true', '2nd', '`Widget`')],
    },
    {
      code: 'this.store.save(item, false)',
      errors: [error('false', '2nd', '`this.store.save`')],
    },
    {
      code: 'client?.request(url, true)',
      errors: [error('true', '2nd', '`client.request`')],
    },
    {
      code: 'factory()(a, true)',
      errors: [error('true', '2nd', 'this call')],
    },
    {
      code: 'getList().toggle("open", true)',
      errors: [error('true', '2nd', '`toggle`')],
    },
    {
      code: 'obj["run"](a, false)',
      errors: [error('false', '2nd', '`obj.run`')],
    },
    {
      code: 'class A extends B { #go(a, b) {} constructor() { super(true, 1); this.#go(1, false); } }',
      errors: [error('true', '1st', '`super`'), error('false', '2nd', '`this.#go`')],
    },
    {
      code: 'setVisible(true)',
      options: [{ allowSingleArgument: false }],
      errors: [error('true', '1st', '`setVisible`')],
    },
    {
      code: 'save(data, /* overwrite= */ true)',
      options: [{ allowLabeledArguments: false }],
      errors: [
        {
          messageId: 'positionalBooleanNoLabel',
          data: { value: 'true', position: '2nd', callee: '`save`' },
        },
      ],
    },
    {
      code: 'save(\n  data,\n  true,\n  "x", // label for x, not for true\n)',
      errors: [error('true', '2nd', '`save`', { line: 3, column: 3 })],
    },
    {
      code: 'save(\n  data, // label for data\n  true,\n)',
      errors: [error('true', '2nd', '`save`', { line: 3, column: 3 })],
    },
    {
      code: 'save(\n  data,\n  true, // label for true\n  false,\n)',
      errors: [error('false', '3rd', '`save`', { line: 4, column: 3 })],
    },
    {
      code: 'save(\n  data,\n  true\n  // , false\n)',
      errors: [error('true', '2nd', '`save`', { line: 3, column: 3 })],
    },
    {
      code: 'el.addEventListener("click", onClick, true)',
      options: [{ ignoreFunctions: ['removeEventListener', 'other.*'] }],
      errors: [error('true', '3rd', '`el.addEventListener`')],
    },
    {
      code: 'settings.save(a, true)',
      options: [{ ignoreFunctions: ['set*'] }],
      errors: [error('true', '2nd', '`settings.save`')],
    },
    {
      code: 'f(a, b, c, d, e, f, g, h, i, j, true)',
      errors: [error('true', '11th', '`f`')],
    },
  ],
});

tsRuleTester.run('no-boolean-literal-args (TypeScript)', rule, {
  valid: [
    'save<Item>(item, { overwrite: true })',
    'useState<boolean>(false)',
    {
      code: '(repo satisfies Repo).save(item, false)',
      options: [{ ignoreFunctions: ['repo.save'] }],
    },
  ],
  invalid: [
    {
      code: 'save<Item>(item, true)',
      errors: [error('true', '2nd', '`save`')],
    },
    {
      code: 'repo!.save(item, false)',
      errors: [error('false', '2nd', '`repo.save`')],
    },
    {
      code: '(repo satisfies Repo).save(item, false)',
      errors: [error('false', '2nd', '`repo.save`')],
    },
    {
      code: '(<Repo>repo).save(item, false)',
      errors: [error('false', '2nd', '`repo.save`')],
    },
    {
      code: '(save<Item>)(item, false)',
      errors: [error('false', '2nd', '`save`')],
    },
  ],
});
