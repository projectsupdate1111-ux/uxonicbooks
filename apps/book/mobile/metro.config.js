const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// macOS creates AppleDouble files when copying this project to an external drive.
// Their names can look like Expo Router pages, but their contents are not source code.
config.resolver.blockList = [
  ...config.resolver.blockList,
  /(^|[/\\])\._[^/\\]+$/,
];

module.exports = config;
