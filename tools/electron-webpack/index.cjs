function electronTypeScriptLoader(configFile) {
  return {
    loader: require.resolve('ts-loader'),
    options: {
      compiler: 'typescript7',
      transpileOnly: true,
      configFile,
    },
  }
}

exports.electronTypeScriptLoader = electronTypeScriptLoader
