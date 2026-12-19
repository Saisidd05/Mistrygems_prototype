const config = {
  appId: 'in.mistrygems.app',
  appName: 'Mistry Gems',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // When running against live production backend, uncomment:
    // url: 'https://www.mistrygems.in/login',
    cleartext: false,
  },
  android: {
    backgroundColor: '#121315',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#121315',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#121315',
    },
  },
}

export default config
