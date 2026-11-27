import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    rules: {
      "react/no-danger": "error",
      "react/jsx-no-script-url": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[object.name='sql'][property.name=/^(raw|identifier)$/]",
          message: "Bind values with sql`...` instead of building SQL from strings.",
        },
      ],
    },
  },
  {
    files: ["src/engine/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/*", "next", "next/*", "react", "react-dom"], message: "The engine is plain TypeScript and is shared by browser and server." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/ui/**", "src/features/**", "src/app/**/*.tsx"],
    ignores: ["src/app/**/page.tsx", "src/app/**/layout.tsx", "src/app/api/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/server/db", "@/server/db/*", "pg", "drizzle-orm", "drizzle-orm/*"], message: "Read data through the services in src/server, not the database directly." },
          ],
        },
      ],
    },
  },
]);
