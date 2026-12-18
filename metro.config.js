const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Enable expo-sqlite wa-sqlite WASM asset bundling and COOP/COEP headers for Expo Web
config.resolver.assetExts = [...(config.resolver.assetExts || []), 'wasm'];
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      middleware(req, res, next);
    };
  },
};

module.exports = withNativeWind(config, { input: './global.css' });
