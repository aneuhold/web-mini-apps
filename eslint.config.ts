import reactNextConfig from '@aneuhold/eslint-config/src/configs/react-next-config';
import { aneuholdRules } from '@aneuhold/eslint-config/src/rules';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  ...reactNextConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    extends: [aneuholdRules]
  },
  { ignores: ['**/next-env.d.ts', 'out', 'app/(routes)/3d-scenes'] }
);
