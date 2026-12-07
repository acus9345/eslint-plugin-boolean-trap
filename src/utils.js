const DOCS_BASE = 'https://github.com/acus9345/eslint-plugin-boolean-trap/blob/main/docs/rules/';

/** @param {string} ruleName */
export const docsUrl = (ruleName) => `${DOCS_BASE}${ruleName}.md`;

/** @param {any} node */
export function isBooleanLiteral(node) {
  return node?.type === 'Literal' && typeof node.value === 'boolean';
}

/**
 * Name of a non-computed (or literal-computed) member/property key.
 * @param {any} key
 * @param {boolean} computed
 * @returns {string | null}
 */
function getKeyName(key, computed) {
  if (!computed && key.type === 'Identifier') return key.name;
  if (key.type === 'PrivateIdentifier') return `#${key.name}`;
  if (key.type === 'Literal' && (typeof key.value === 'string' || typeof key.value === 'number')) {
    return String(key.value);
  }
  if (key.type === 'TemplateLiteral' && key.expressions.length === 0) {
    return key.quasis[0].value.cooked;
  }
  return null;
}

const TS_EXPRESSION_WRAPPERS = new Set([
  'TSNonNullExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
  'TSInstantiationExpression',
]);

/**
 * Dotted name of an expression such as `foo`, `this.save`, `a.b.c` or `#run`.
 * When only the last segment is known (`getThing().toggle`) that segment is returned.
 * @param {any} node
 * @returns {string | null}
 */
export function getStaticName(node) {
  if (!node) return null;
  if (node.type === 'ChainExpression' || TS_EXPRESSION_WRAPPERS.has(node.type)) {
    return getStaticName(node.expression);
  }
  switch (node.type) {
    case 'Identifier':
      return node.name;
    case 'PrivateIdentifier':
      return `#${node.name}`;
    case 'ThisExpression':
      return 'this';
    case 'Super':
      return 'super';
    case 'MemberExpression': {
      const property = getKeyName(node.property, node.computed);
      if (!property) return null;
      const object = getStaticName(node.object);
      return object ? `${object}.${property}` : property;
    }
    default:
      return null;
  }
}

/**
 * Best-effort name for a function, method or method signature.
 * @param {any} node
 * @returns {string | null}
 */
export function getFunctionName(node) {
  if (node.id?.type === 'Identifier') return node.id.name;
  if (node.type === 'TSMethodSignature') return getKeyName(node.key, node.computed);

  let current = node;
  let { parent } = current;
  while (parent && TS_EXPRESSION_WRAPPERS.has(parent.type) && parent.expression === current) {
    current = parent;
    parent = current.parent;
  }

  switch (parent?.type) {
    case 'VariableDeclarator':
      return parent.init === current && parent.id.type === 'Identifier' ? parent.id.name : null;
    case 'MethodDefinition':
    case 'TSAbstractMethodDefinition':
    case 'Property':
    case 'PropertyDefinition':
    case 'AccessorProperty':
    case 'TSAbstractAccessorProperty':
      return parent.value === current ? getKeyName(parent.key, parent.computed) : null;
    case 'AssignmentExpression':
      return parent.right === current ? getStaticName(parent.left) : null;
    default:
      return null;
  }
}

/** @param {string} text */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Builds a predicate for `ignoreFunctions` patterns. `*` matches anything except `.`.
 * A pattern matches the whole dotted name or any trailing segments of it,
 * so `toggle` and `classList.toggle` both ignore `el.classList.toggle(...)`.
 * @param {string[]} patterns
 * @returns {(name: string | null) => boolean}
 */
export function createNameMatcher(patterns) {
  const regexes = patterns.map(
    (pattern) => new RegExp(`^${pattern.split('*').map(escapeRegExp).join('[^.]*')}$`),
  );
  return (name) => {
    if (!name || regexes.length === 0) return false;
    const segments = name.split('.');
    const suffixes = segments.map((_, index) => segments.slice(index).join('.'));
    return regexes.some((regex) => suffixes.some((suffix) => regex.test(suffix)));
  };
}

/** @param {number} n */
export function ordinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}
