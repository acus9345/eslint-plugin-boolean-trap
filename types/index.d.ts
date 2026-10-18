import type { ESLint, Linter, Rule } from 'eslint';

declare const plugin: ESLint.Plugin & {
  meta: { name: string; version: string; namespace: 'boolean-trap' };
  rules: {
    'no-boolean-literal-args': Rule.RuleModule;
    'no-boolean-params': Rule.RuleModule;
  };
  configs: {
    recommended: Linter.Config;
    strict: Linter.Config;
  };
};

export default plugin;
