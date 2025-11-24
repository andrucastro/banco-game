require('dotenv').config();

module.exports = {
  expo: {
    scheme: "banco",
    name: "banco",
    slug: "banco",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.banco.app"
    },
    android: {
      package: "com.banco.app",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-router",
      [
        "expo-web-browser",
        {
          experimentalLauncherActivity: false
        }
      ]
    ],
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.REACT_NATIVE_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.REACT_NATIVE_SUPABASE_PUBLISHABLE_KEY,
    }
  }
};

// Helper to get redirect URL based on platform
function getRedirectUrl() {
  if (process.env.EXPO_PUBLIC_SUPABASE_URL) {
    // Use the scheme:// for mobile apps
    return "banco://auth/callback";
  }
  // Fallback for development
  return "http://localhost:3000/auth/callback";
}

