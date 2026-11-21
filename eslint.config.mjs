import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const pureTypeScriptModules = [
  "src/lib/astro/**/*.{ts,tsx}",
  "src/lib/prompts/**/*.{ts,tsx}",
  "src/lib/tarot/**/*.{ts,tsx}",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: pureTypeScriptModules,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react/**",
                "react-dom",
                "react-dom/*",
                "react-dom/**",
                "next",
                "next/*",
                "next/**",
              ],
              message:
                "src/lib/astro, src/lib/prompts and src/lib/tarot are pure TypeScript and must not import React or Next.js.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
