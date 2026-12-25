import { configDefaults, defineConfig } from 'vitest/config';

// strumenti/*.test.mjs sono scritti per `node --test`: li lancia `npm run controlli`.
export default defineConfig({ test: { exclude: [...configDefaults.exclude, 'strumenti/**'] } });
