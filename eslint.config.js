import js from '@eslint/js';
import globals from 'globals';
import booleanTrap from './src/index.js';

export default [
  js.configs.recommended,
  booleanTrap.configs.recommended,
  { languageOptions: { globals: globals.node } },
];
