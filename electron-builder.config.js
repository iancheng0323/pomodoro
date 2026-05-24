/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: 'com.iancheng.pomodoro',
  productName: 'Pomodoro',
  directories: {
    buildResources: 'resources',
    output: 'dist',
  },
  files: ['out/**/*'],
  mac: {
    category: 'public.app-category.productivity',
    target: [{ target: 'dir', arch: ['arm64'] }],
    identity: null,
    hardenedRuntime: false,
    gatekeeperAssess: false,
  },
  asar: true,
}
