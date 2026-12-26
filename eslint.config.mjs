import { defineConfig, globalIgnores } from "eslint/config";
import a11y from "eslint-plugin-jsx-a11y";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Debug lines end up in logs and in visitors' browsers, sometimes with personal data in them
  { files: ['app/**', 'components/**', 'server/**'], rules: { 'no-console': ['error', { allow: ['warn', 'error'] }], 'no-undef': 'error' } },
  // Every field has a label, every button can be reached with the keyboard, and so on. The plugin comes with eslint-config-next.
  { files: ['app/**', 'components/**'], rules: { ...a11y.flatConfigs.recommended.rules } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    "public/3d/draco/**", // unpacks the 3D model; copied from three.js
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-test/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
