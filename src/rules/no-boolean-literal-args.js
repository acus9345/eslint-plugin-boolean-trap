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
     * @param {import('eslint').AST.Token | null} callCloseParen
     */
    function isLabeled(arg, callCloseParen) {
      /** @type {import('estree').Node | import('eslint').AST.Token} */
      let startToken = arg;
      /** @type {import('estree').Node | import('eslint').AST.Token} */
      let endToken = arg;

      while (true) {
        const prev = sourceCode.getTokenBefore(startToken);
        if (
          sourceCode
            .getCommentsBefore(startToken)
            .some((comment) => comment.type !== 'Line' || comment.loc?.start.line !== prev?.loc?.end.line)
        ) {
          return true;
        }
        if (
          sourceCode
            .getCommentsAfter(endToken)
            .some((comment) => comment.type !== 'Line' || comment.loc?.start.line === endToken.loc?.end.line)
        ) {
          return true;
        }
        const next = sourceCode.getTokenAfter(endToken);
        if (
          next?.value === ',' &&
          sourceCode
            .getCommentsAfter(next)
            .some((comment) => comment.type === 'Line' && comment.loc?.start.line === endToken.loc?.end.line)
        ) {
          return true;
        }
        if (prev?.value === '(' && next?.value === ')' && next !== callCloseParen) {
          startToken = prev;
          endToken = next;
          continue;
        }
        return false;
      }
    }

    /** @param {import('estree').CallExpression | import('estree').NewExpression} node */
    function check(node) {
      const args = node.arguments;
      if (options.allowSingleArgument && args.length === 1) return;
      if (!args.some(isBooleanLiteral)) return;

      const name = getStaticName(node.callee);
      if (isIgnored(name)) return;
      const callee = name ? `\`${name}\`` : 'this call';
      const callCloseParen = sourceCode.getLastToken(node);

      args.forEach((arg, index) => {
        if (!isBooleanLiteral(arg)) return;
        if (options.allowLabeledArguments && isLabeled(arg, callCloseParen)) return;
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
