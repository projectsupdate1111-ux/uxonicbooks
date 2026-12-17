const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");
module.exports = defineConfig([
  expo,
  { ignores: ["dist/**", ".expo/**", ".smoke-dist/**", ".smoke-artifacts/**", ".gradle-user/**", "android/**", "tests/**", "**/._*"] },
  {
    // react-native-razorpay ships no types and no package.json "exports" that
    // the eslint resolver recognises. The ambient declaration in
    // src/types/react-native-razorpay.d.ts provides TypeScript coverage.
    rules: {
      "import/no-unresolved": ["error", { ignore: ["react-native-razorpay"] }],
    },
  },
]);
