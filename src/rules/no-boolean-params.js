import { createNameMatcher, docsUrl, getFunctionName, isBooleanLiteral } from '../utils.js';

const DEFAULTS = {
  allowSingleParameter: true,
  ignoreFunctions: /** @type {string[]} */ ([]),
};

const NULLISH_TYPES = new Set(['TSUndefinedKeyword', 'TSNullKeyword']);

/**
 * `boolean`, or a union of `boolean`/`true`/`false` with `null`/`undefined`.
 * @param {any} type
 */
function isBooleanType(type) {
  if (type.type === 'TSBooleanKeyword') return true;
  if (type.type === 'TSLiteralType') return isBooleanLiteral(type.literal);
  if (type.type !== 'TSUnionType') return false;
  let hasBoolean = false;
  for (const member of type.types) {
    if (member.type === 'TSBooleanKeyword' || (member.type === 'TSLiteralType' && isBooleanLiteral(member.literal))) {
      hasBoolean = true;
    } else if (!NULLISH_TYPES.has(member.type)) {
      return false;
    }
  }
  return hasBoolean;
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
  return (
    (node.parent?.type === 'MethodDefinition' || node.parent?.type === 'Property') &&
    node.parent.kind === 'set' &&
    node.parent.value === node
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
