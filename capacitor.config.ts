import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.itu.varotra',
  appName: 'Varotra',
  webDir: 'dist',
  plugins: {
    FirebaseAuthentication: {
      // On garde la connexion dans le SDK Firebase JavaScript (utilisé partout dans l'app)
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;