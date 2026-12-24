// Metro settings for the browser build of the critics only (build.sh): the database needs wasm there.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(path.join(__dirname, '../..'));
config.resolver.assetExts.push('wasm');
if (process.env.CRITICS_LIVE) {
  config.resolver.resolveRequest = (ctx, name, platform) =>
    name === 'expo-secure-store'
      ? { type: 'sourceFile', filePath: path.join(__dirname, 'web-secure-store.js') }
      : ctx.resolveRequest(ctx, name, platform);
}
module.exports = config;
