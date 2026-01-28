// eslint.config.mjs
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  ...tseslint.configs.recommended,
  prettier, // Disables ESLint rules that might conflict with Prettier
);