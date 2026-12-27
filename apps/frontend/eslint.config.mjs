import parser from "@typescript-eslint/parser";
import a11y from "eslint-plugin-jsx-a11y";

export default [
  {
    ...a11y.flatConfigs.recommended,
    files: ["src/**/*.tsx"],
    languageOptions: { parser },
  },
];
