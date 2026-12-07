import { createNameMatcher, docsUrl, getFunctionName, isBooleanLiteral } from '../utils.js';

const DEFAULTS = {
  allowSingleParameter: true,
  ignoreFunctions: /** @type {string[]} */ ([]),
};

const NULLISH_TYPES = new Set(['TSUndefinedKeyword', 'TSNullKeyword']);

/**
 * `boolean`, a boolean literal type, or a (possibly nested) union of those with `null`/`undefined`.
 * @param {any} type
 */
function isBooleanType(type) {
  let hasBoolean = false;

  /** @param {any} member */
  function visit(member) {
    if (member.type === 'TSParenthesizedType') return visit(member.typeAnnotation);
    if (member.type === 'TSBooleanKeyword') {
      hasBoolean = true;
      return true;
    }
    if (member.type === 'TSLiteralType') {
      if (!isBooleanLiteral(member.literal)) return false;
      hasBoolean = true;
      return true;
    }
    if (member.type === 'TSUnionType') return member.types.every(visit);
    return NULLISH_TYPES.has(member.type);
  }

  return visit(type) && hasBoolean;
}

/** @param {any} identifier */
const hasBooleanAnnotation = (identifier) =>
  identifier.typeAnnotation?.typeAnnotation != null && isBooleanType(identifier.typeAnnotation.typeAnnotation);

/**
 * The identifier of a positional boolean parameter, or null.
 * Destructured parameters are fine: that is the recommended fix.
 * @param {any} param
 */
function getBooleanParam(param) {
  const target = param.type === 'TSParameterProperty' ? param.parameter : param;
  if (target.type === 'AssignmentPattern') {
    if (target.left.type !== 'Identifier') return null;
    return isBooleanLiteral(target.right) || hasBooleanAnnotation(target.left) ? target.left : null;
  }
  if (target.type === 'Identifier' && hasBooleanAnnotation(target)) return target;
  return null;
}

/** @param {any} node */
function isSetter(node) {
  if (node.type === 'TSMethodSignature') return node.kind === 'set';
  const { parent } = node;
  return (
    (parent?.type === 'MethodDefinition' ||
      parent?.type === 'TSAbstractMethodDefinition' ||
      parent?.type === 'Property') &&
    parent.kind === 'set' &&
    parent.value === node
  );
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow positional boolean parameters in function signatures',
      recommended: true,
      url: docsUrl('no-boolean-params'),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowSingleParameter: { type: 'boolean' },
          ignoreFunctions: { type: 'array', items: { type: 'string' }, uniqueItems: true },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [DEFAULTS],
    messages: {
      booleanParam:
        'Positional boolean parameter `{{name}}` in {{fn}} forces callers to write bare `true`/`false`. Accept an options object (`{ {{name}} }`) or split it into well-named functions.',
    },
  },

  create(context) {
    const options = { ...DEFAULTS, ...context.options[0] };
    const isIgnored = createNameMatcher(options.ignoreFunctions);

    /** @param {any} node */
    function check(node) {
      if (isSetter(node)) return;
      // A TypeScript `this` parameter is not passed by callers.
      const params = node.params.filter(
        (/** @type {any} */ param) => !(param.type === 'Identifier' && param.name === 'this'),
      );
      if (options.allowSingleParameter && params.length === 1) return;

      const booleanParams = params.map(getBooleanParam).filter(Boolean);
      if (booleanParams.length === 0) return;

      const name = getFunctionName(node);
      if (isIgnored(name)) return;
      const fn = name ? `\`${name}\`` : 'an anonymous function';

      for (const identifier of booleanParams) {
        context.report({
          node: identifier,
          messageId: 'booleanParam',
          data: { name: identifier.name, fn },
        });
      }
    }

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
      TSDeclareFunction: check,
      TSEmptyBodyFunctionExpression: check,
      TSMethodSignature: check,
    };
  },
};
