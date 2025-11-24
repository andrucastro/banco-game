import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, Platform, Alert } from 'react-native';
import { supabase } from '../lib/subabase';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Image } from 'expo-image';

// Complete the auth session for better UX
WebBrowser.maybeCompleteAuthSession();

// Extract params from URL hash (mobile OAuth redirect)
function extractParamsFromUrl(url) {
  try {
    const parsedUrl = new URL(url);
    const hash = parsedUrl.hash.substring(1); // Remove the leading '#'
    const params = new URLSearchParams(hash);
    
    return {
      access_token: params.get("access_token"),
      expires_in: parseInt(params.get("expires_in") || "0"),
      refresh_token: params.get("refresh_token"),
      token_type: params.get("token_type"),
      provider_token: params.get("provider_token"),
      code: params.get("code"),
    };
  } catch (error) {
    console.error('Error extracting params from URL:', error);
    return {};
  }
}

async function onSignInButtonPress(router) {
  console.debug('onSignInButtonPress - start');
  
  // Get the app scheme from config
  const scheme = Constants.expoConfig?.scheme || 'banco';
  // This is where Supabase will redirect us AFTER processing the OAuth callback
  const redirectTo = `${scheme}://google-auth`;
  
  // Get Supabase URL from config for the callback URL that Google will use
  const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl;
  if (!supabaseUrl) {
    Alert.alert('Error', 'Supabase URL not configured');
    return;
  }
  
  // Supabase's callback URL that Google should redirect to
  // IMPORTANT: This exact URL must be in Google Cloud Console's authorized redirect URIs
  const supabaseCallbackUrl = `${supabaseUrl}/auth/v1/callback`;
  
  console.log('📋 Configuration Check:');
  console.log('  - Deep link redirect:', redirectTo);
  console.log('  - Supabase callback URL:', supabaseCallbackUrl);
  console.log('  - Make sure this exact URL is in Google Cloud Console:');
  console.log('    ' + supabaseCallbackUrl);

  try {
    const res = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // redirectTo: where Supabase redirects us AFTER processing the OAuth callback
        // Supabase should use its own HTTPS callback URL when talking to Google
        redirectTo: redirectTo,
        queryParams: { prompt: "consent" },
        skipBrowserRedirect: true,
      },
    });

    const googleOAuthUrl = res.data?.url;

    if (!googleOAuthUrl) {
      console.error("no oauth url found!");
      if (res.error) {
        console.error('OAuth error:', res.error);
        Alert.alert('Error', res.error.message || 'Failed to start Google sign-in');
      }
      return;
    }

    // Debug: Log the OAuth URL
    console.log('🔍 DEBUG: Supabase OAuth URL:');
    console.log(googleOAuthUrl);
    console.log('ℹ️  Note: This is Supabase\'s authorize endpoint.');
    console.log('ℹ️  Supabase will redirect to Google and should use its own callback URL.');
    console.log('ℹ️  Expected Google redirect_uri: https://ptlcgstownddkhthhgoq.supabase.co/auth/v1/callback');
    console.log('ℹ️  Make sure this URL is added to Google Cloud Console\'s authorized redirect URIs!');

    // For web, use different approach
    if (Platform.OS === "web") {
      // On web, redirect directly
      window.location.href = googleOAuthUrl;
      return;
    }

    // For mobile, we need to intercept the redirect from Supabase's callback
    // The flow: Google -> Supabase callback -> Our deep link
    // We'll wait for Supabase to redirect to our deep link after processing
    const result = await WebBrowser.openAuthSessionAsync(
      googleOAuthUrl,
      redirectTo, // This is where we expect to land after Supabase processes it
      { showInRecents: true },
    ).catch((err) => {
      console.error('onSignInButtonPress - openAuthSessionAsync - error', { err });
      Alert.alert('Error', 'Failed to open Google sign-in. Please try again.');
    });

    console.debug('onSignInButtonPress - openAuthSessionAsync - result', { result });

    if (result && result.type === "success") {
      console.debug('onSignInButtonPress - openAuthSessionAsync - success');
      const url = result.url;
      console.debug('onSignInButtonPress - redirect URL:', url);
      
      // Extract params from the redirect URL
      const params = extractParamsFromUrl(url);
      console.debug('onSignInButtonPress - extracted params', { params });

      if (params.access_token && params.refresh_token) {
        console.debug('onSignInButtonPress - setSession');
        const { data, error } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });

        console.debug('onSignInButtonPress - setSession - result', { data, error });

        if (error) {
          console.error('Session error:', error);
          Alert.alert('Error', error.message || 'Failed to create session');
          return;
        }

        if (data?.session) {
          // Successfully signed in, router will handle redirect via AuthProvider
          router.replace('/(game)/home');
        }
      } else {
        console.error('onSignInButtonPress - setSession - failed: missing tokens');
        console.error('URL was:', url);
        Alert.alert('Error', 'Failed to sign in. Please try again.');
      }
    } else if (result && result.type === "cancel") {
      console.debug('onSignInButtonPress - user cancelled');
      // User cancelled, no need to show error
    } else {
      console.error('onSignInButtonPress - openAuthSessionAsync - failed');
      console.error('Result:', result);
      Alert.alert('Error', 'Sign-in was cancelled or failed. Please try again.');
    }
  } catch (err) {
    console.error('onSignInButtonPress - error', err);
    Alert.alert('Error', err.message || 'Failed to sign in with Google. Please try again.');
  }
}

export default function GoogleSignInButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Warm up the browser for better performance
  useEffect(() => {
    if (Platform.OS !== "web") {
      WebBrowser.warmUpAsync();
      return () => {
        WebBrowser.coolDownAsync();
      };
    }
  }, []);

  const handlePress = async () => {
    setLoading(true);
    try {
      await onSignInButtonPress(router);
    } catch (error) {
      console.error('Google sign-in button error:', error);
      Alert.alert('Error', error.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={styles.button}
      activeOpacity={0.8}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#757575" />
      ) : (
        <>
          <Image
            source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }}
            style={styles.googleLogo}
            contentFit="contain"
          />
          <Text style={styles.buttonText}>
            Sign in with Google
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 15,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2, // For Android shadow
    marginTop: 15,
    minHeight: 48,
  },
  googleLogo: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  buttonText: {
    fontSize: 16,
    color: '#757575',
    fontWeight: '500',
  },
});

