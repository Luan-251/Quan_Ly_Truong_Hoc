// ESLint cấu hình phẳng (flat config) dùng chung cho cả monorepo.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'docs/prototype/**',
      'apps/api/prisma/migrations/**',
      'apps/mobile/www/**',
      'apps/mobile/android/**',
      'apps/mobile/ios/**',
      '**/playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  // Backend (NestJS) + script Node
  {
    files: [
      'apps/api/**/*.ts',
      'packages/shared/**/*.ts',
      '*.mjs',
      '.husky/*.mjs',
      'apps/mobile/scripts/*.mjs',
    ],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
  // Frontend (React)
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  // File cấu hình CommonJS (jest.config.js)
  {
    files: ['**/*.cjs', 'apps/api/jest.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  // Các file này cố ý export cả hằng/hàm cùng component (không ảnh hưởng Fast Refresh đáng kể)
  {
    files: [
      'apps/web/src/app/providers.tsx',
      'apps/web/src/app/router.tsx',
      'apps/web/src/components/ui/Icon.tsx',
      'apps/web/src/components/ui/Toast.tsx',
    ],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  prettier,
);
