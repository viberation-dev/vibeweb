import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // New with Next 16 (react-hooks 7). Warnings, because the existing hits are
    // deliberate: reading localStorage after mount is what avoids a hydration
    // mismatch, and FilterDimension's module variable is set on click.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/globals": "warn",
    },
  },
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
