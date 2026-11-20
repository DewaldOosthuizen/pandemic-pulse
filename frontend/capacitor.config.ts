import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: "com.covid19.hub",
  appName: "pandemicpulse",
  webDir: "dist",
  server: {
    androidScheme: 'https'
  }
};

export default config;
