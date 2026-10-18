import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Linter } from 'eslint';
import plugin from '../src/index.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const ruleNames = Object.keys(plugin.rules);

describe('plugin', () => {
  it('exposes package metadata', () => {
    assert.equal(plugin.meta.name, pkg.name);
    assert.equal(plugin.meta.version, pkg.version);
  });

  it('enables every rule in the recommended and strict configs', () => {
    for (const configName of ['recommended', 'strict']) {
      const config = plugin.configs[configName];
      assert.equal(config.plugins['boolean-trap'], plugin);
      assert.deepEqual(
        Object.keys(config.rules).sort(),
        ruleNames.map((name) => `boolean-trap/${name}`).sort(),
      );
    }
  });

  for (const name of ruleNames) {
    it(`documents ${name}`, () => {
      const { docs } = plugin.rules[name].meta;
      assert.ok(docs.description);
      assert.ok(docs.url.endsWith(`/docs/rules/${name}.md`));
      assert.ok(existsSync(new URL(`../docs/rules/${name}.md`, import.meta.url)), 'docs file exists');
      assert.ok(readme.includes(`docs/rules/${name}.md`), 'README links the rule');
    });
  }

  it('reports the boolean trap end to end with the recommended config', () => {
    const linter = new Linter();
    const code = [
      'function load(url, cache = true) {}',
      'load("/a", false);',
      'el.addEventListener("click", onClick, true);',
      'setVisible(true);',
      'load("/b", /* cache= */ false);',
    ].join('\n');
    const messages = linter.verify(code, [plugin.configs.recommended], { filename: 'example.js' });
    assert.deepEqual(
      messages.map(({ ruleId, line }) => `${line}:${ruleId}`),
      ['1:boolean-trap/no-boolean-params', '2:boolean-trap/no-boolean-literal-args', '3:boolean-trap/no-boolean-literal-args'],
    );
  });

  it('flags single-argument calls with the strict config', () => {
    const linter = new Linter();
    const messages = linter.verify('setVisible(true);', [plugin.configs.strict], { filename: 'example.js' });
    assert.equal(messages.length, 1);
    assert.equal(messages[0].ruleId, 'boolean-trap/no-boolean-literal-args');
  });
});
