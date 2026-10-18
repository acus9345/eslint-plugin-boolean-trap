import { createNameMatcher, docsUrl, getStaticName, isBooleanLiteral, ordinal } from '../utils.js';

const DEFAULTS = {
  allowSingleArgument: true,
  allowLabeledArguments: true,
  ignoreFunctions: /** @type {string[]} */ ([]),
};

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow passing boolean literals as positional arguments',
      recommended: true,
      url: docsUrl('no-boolean-literal-args'),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowSingleArgument: { type: 'boolean' },
          allowLabeledArguments: { type: 'boolean' },
          ignoreFunctions: { type: 'array', items: { type: 'string' }, uniqueItems: true },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [DEFAULTS],
    messages: {
      positionalBoolean:
        '`{{value}}` passed as the {{position}} argument of {{callee}} says nothing about what it does. Use an options object, a named constant, or label it: `/* name= */ {{value}}`.',
      positionalBooleanNoLabel:
        '`{{value}}` passed as the {{position}} argument of {{callee}} says nothing about what it does. Use an options object or a named constant.',
    },
  },

  create(context) {
    const options = { ...DEFAULTS, ...context.options[0] };
    const { sourceCode } = context;
    const isIgnored = createNameMatcher(options.ignoreFunctions);

    /**
     * `fn(/* force *\/ true)`, `fn(true /* force *\/)` and a `// force` line comment
     * right after the trailing comma all count as a label.
     * @param {import('estree').Node} arg
     */
    function isLabeled(arg) {
      if (sourceCode.getCommentsBefore(arg).length > 0) return true;
      if (sourceCode.getCommentsAfter(arg).length > 0) return true;
      const next = sourceCode.getTokenAfter(arg);
      if (next?.value !== ',') return false;
      return sourceCode
        .getCommentsAfter(next)
        .some((comment) => comment.type === 'Line' && comment.loc?.start.line === arg.loc?.end.line);
    }

    /** @param {import('estree').CallExpression | import('estree').NewExpression} node */
    function check(node) {
      const args = node.arguments;
      if (options.allowSingleArgument && args.length === 1) return;
      if (!args.some(isBooleanLiteral)) return;

      const name = getStaticName(node.callee);
      if (isIgnored(name)) return;
      const callee = name ? `\`${name}\`` : 'this call';

      args.forEach((arg, index) => {
        if (!isBooleanLiteral(arg)) return;
        if (options.allowLabeledArguments && isLabeled(arg)) return;
        context.report({
          node: arg,
          messageId: options.allowLabeledArguments ? 'positionalBoolean' : 'positionalBooleanNoLabel',
          data: {
            value: String(/** @type {import('estree').Literal} */ (arg).value),
            position: ordinal(index + 1),
            callee,
          },
        });
      });
    }

    return {
      CallExpression: check,
      NewExpression: check,
    };
  },
};
