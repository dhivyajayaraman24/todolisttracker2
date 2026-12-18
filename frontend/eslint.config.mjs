import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const jsxUsesVars = {
  rules: {
    'uses-vars': {
      create(context) {
        return {
          JSXIdentifier(node) {
            if (/^[A-Z]/.test(node.name)) {
              context.sourceCode.markVariableAsUsed(node.name, node);
            }
          },
        };
      },
    },
  },
};

export default [
  {
    ignores: ['coverage/**', 'dist/**', 'node_modules/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.vitest,
        ...globals.node,
      },
    },
    plugins: {
      'jsx-uses-vars': jsxUsesVars,
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'jsx-uses-vars/uses-vars': 'error',
    },
  },
];
