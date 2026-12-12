import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', 'coverage', 'jest.config.js']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Express needs every argument on an error handler, even unused ones.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
