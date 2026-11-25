# Changelog

## [1.0.1] - 2026-11-25

### Fixed
- Fix scoped isLabeled comment/grouping-parens handling, TypeScript wrapper unwrapping, AccessorProperty names, and standalone TS boolean literal types.

## 1.0.0 - 2026-10-18

Initial release.

- `no-boolean-literal-args`: report boolean literals passed as positional arguments, with `allowSingleArgument`, `allowLabeledArguments` and `ignoreFunctions` options.
- `no-boolean-params`: report positional boolean parameters (boolean defaults and TypeScript `boolean` annotations), with `allowSingleParameter` and `ignoreFunctions` options.
- `recommended` and `strict` flat configs.
