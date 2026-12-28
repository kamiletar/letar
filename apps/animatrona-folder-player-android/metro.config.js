const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config')
const path = require('node:path')
const root = path.resolve(__dirname, '../..')
module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [path.join(root, 'node_modules'), path.join(root, 'libs')],
  resolver: { nodeModulesPaths: [path.join(__dirname, 'node_modules'), path.join(root, 'node_modules')] },
})
