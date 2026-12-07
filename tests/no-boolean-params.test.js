import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import * as tsParser from '@typescript-eslint/parser';
import rule from '../src/rules/no-boolean-params.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();
const tsRuleTester = new RuleTester({ languageOptions: { parser: tsParser } });

const error = (name, fn, extra = {}) => ({ messageId: 'booleanParam', data: { name, fn }, ...extra });

ruleTester.run('no-boolean-params', rule, {
  valid: [
    'function save(data, { overwrite = false } = {}) {}',
    'function render(force = false) {}',
    'const f = (a, b = 1, c = "x") => {}',
    'function f(a, b) {}',
    'function f(a, ...rest) {}',
    'function f(a, [b = false]) {}',
    'const o = { set visible(value = false) {} }',
    'class A { set visible(v = true) {} }',
    {
      code: 'function legacyApi(a, b = false) {}',
      options: [{ ignoreFunctions: ['legacy*'] }],
    },
    {
      code: 'class Store { save(item, overwrite = false) {} }',
      options: [{ ignoreFunctions: ['save'] }],
    },
    {
      code: 'module.exports.run = function (task, dry = false) {}',
      options: [{ ignoreFunctions: ['exports.run'] }],
    },
  ],
  invalid: [
    {
      code: 'function save(data, overwrite = false) {}',
      errors: [error('overwrite', '`save`', { line: 1, column: 21, endColumn: 30 })],
    },
    {
      code: 'const load = (url, cache = true, retry = false) => {}',
      errors: [error('cache', '`load`'), error('retry', '`load`')],
    },
    {
      code: 'const load = function (url, cache = true) {}',
      errors: [error('cache', '`load`')],
    },
    {
      code: 'class Store { save(item, overwrite = false) {} }',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'class Store { #save = (item, overwrite = false) => {} }',
      errors: [error('overwrite', '`#save`')],
    },
    {
      code: 'const api = { fetch(url, force = true) {} }',
      errors: [error('force', '`fetch`')],
    },
    {
      code: 'module.exports.run = function (task, dry = false) {}',
      errors: [error('dry', '`module.exports.run`')],
    },
    {
      code: 'items.map((item, verbose = false) => item)',
      errors: [error('verbose', 'an anonymous function')],
    },
    {
      code: 'function render(force = false) {}',
      options: [{ allowSingleParameter: false }],
      errors: [error('force', '`render`')],
    },
    {
      code: 'function legacyApi(a, b = false) {}',
      options: [{ ignoreFunctions: ['modern*'] }],
      errors: [error('b', '`legacyApi`')],
    },
  ],
});

tsRuleTester.run('no-boolean-params (TypeScript)', rule, {
  valid: [
    'function setVisible(visible: boolean) {}',
    'function f(this: Window, visible: boolean) {}',
    'function f(a: string, b: boolean | string) {}',
    'function f(a: string, opts: { force: boolean }) {}',
    'function f(a: string, b: number = 1) {}',
    'type Fn = (a: string, b: boolean) => void',
    'function f(a: string, b: (boolean | string) | undefined) {}',
    'function f(a: string, b: null | undefined) {}',
    {
      code: 'abstract class A { abstract set visible(value: boolean); }',
      options: [{ allowSingleParameter: false }],
    },
    {
      code: 'interface A { set visible(value: boolean); }',
      options: [{ allowSingleParameter: false }],
    },
    {
      code: 'type A = { set visible(value: boolean); }',
      options: [{ allowSingleParameter: false }],
    },
    {
      code: 'const save = ((data: Data, overwrite = false) => {}) as SaveFn;',
      options: [{ ignoreFunctions: ['save'] }],
    },
  ],
  invalid: [
    {
      code: 'function save(data: Data, overwrite: boolean) {}',
      errors: [error('overwrite', '`save`', { column: 27 })],
    },
    {
      code: 'function save(data: Data, overwrite?: boolean | undefined) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'function save(data: Data, overwrite: true | false | null) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'function save(data: Data, overwrite: (true | false) | undefined) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'function save(data: Data, overwrite: boolean | (null | undefined)) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'const save = ((data: Data, overwrite = false) => {}) as SaveFn;',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'class Store { save = ((item: Item, overwrite = false) => {}) satisfies SaveFn; }',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'module.exports.run = ((task: Task, dry = false) => {}) as RunFn;',
      errors: [error('dry', '`module.exports.run`')],
    },
    {
      code: 'function save(data: Data, overwrite: boolean = false) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'function f(this: Window, a: string, flag: boolean) {}',
      errors: [error('flag', '`f`')],
    },
    {
      code: 'declare function save(data: Data, overwrite: boolean): void;',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'interface Store { save(item: Item, overwrite: boolean): void }',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'abstract class Store { abstract save(item: Item, overwrite: boolean): void }',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'class Store { constructor(private name: string, private readonly strict: boolean) {} }',
      errors: [error('strict', '`constructor`')],
    },
    {
      code: 'function save(data: Data, overwrite: true) {}',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'class Store { accessor save = (item: Item, overwrite: boolean) => {} }',
      errors: [error('overwrite', '`save`')],
    },
    {
      code: 'class A { set [(a: string, b = false) => "k"](v: number) {} }',
      errors: [error('b', 'an anonymous function')],
    },
  ],
});
