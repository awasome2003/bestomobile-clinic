const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  watchFolders: [path.resolve(__dirname)],
  watcher: {
    additionalExts: [],
  },
  resolver: {
    // Add .cjs so Metro can resolve packages like axios that use CommonJS exports
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs'],
    blockList: [
      // Exclude native CMake build dirs — .o.tmp files cause Metro watcher crashes
      /node_modules\/.*\/android\/\.cxx\/.*/,
      /node_modules\/.*\/android\/build\/.*/,
    ],
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = mergeConfig(defaultConfig, config);
