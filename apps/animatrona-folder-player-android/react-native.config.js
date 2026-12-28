// SyncPackage регистрируется вручную, у менеджера нет сгенерированного JNI-модуля.
module.exports = {
  dependencies: {
    '@letar/exoplayer-ass': { platforms: { android: null } },
    '@letar/exoplayer-sync': { platforms: { android: null } },
  },
}
