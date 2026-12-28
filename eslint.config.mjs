import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      ".open-next/**",
      ".wrangler/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      // Build output anywhere, not just at the repo root, and the Claude Code
      // worktrees under .claude/ that each carry their own .next.
      "**/.next/**",
      ".claude/**",
    ],
  },
];

export default eslintConfig;
