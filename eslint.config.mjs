import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Our own code never uses useEffect (useSyncExternalStore, ref callbacks, event handlers).
    files: ["app/**", "components/site/**", "components/doc/**", "lib/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              importNames: ["useEffect", "useLayoutEffect"],
              message:
                "No effects: use useSyncExternalStore, ref callbacks or event handlers.",
            },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "React", property: "useEffect", message: "No effects." },
      ],
    },
  },
  {
    // shadcn/ui files (components/ui, hooks) stay as the CLI ships them.
    files: ["components/ui/**", "hooks/**"],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  globalIgnores([
    ".next/**",
    ".next-*/**",
    "out/**",
    ".open-next/**",
    ".wrangler/**",
    "lib/generated/**",
    "build/**",
    "next-env.d.ts",
    // Vendored from opngw unchanged.
    "scripts/opngw-pack.mjs",
  ]),
])
