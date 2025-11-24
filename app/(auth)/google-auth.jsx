import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/subabase';

export default function GoogleAuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState('Signing in...');
  const [error, setError] = useState(null);

  useEffect(() => {
    handleGoogleAuthCallback();
  }, [params]);

  async function handleGoogleAuthCallback() {
    try {
      // Get tokens from URL parameters (Supabase redirects with tokens in hash)
      const accessToken = params.access_token || params['#access_token'];
      const refreshToken = params.refresh_token || params['#refresh_token'];
      const errorParam = params.error || params['#error'];

      if (errorParam) {
        const errorDescription = params.error_description || params['#error_description'] || errorParam;
        setError(errorDescription);
        setStatus('Sign-in failed');
        setTimeout(() => {
          router.replace('/(auth)/login');
        }, 3000);
        return;
      }

      if (accessToken && refreshToken) {
        // Exchange the tokens for a session
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) {
          console.error('Session error:', error);
          setError(error.message);
          setStatus('Sign-in failed');
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 3000);
          return;
        }

        if (data?.session) {
          setStatus('Signed in successfully! Redirecting...');
          // Wait a moment then redirect to home
          setTimeout(() => {
            router.replace('/(game)/home');
          }, 1500);
        } else {
          setError('Session not created');
          setStatus('Sign-in failed');
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 2000);
        }
      } else {
        // Try to get tokens from URL hash manually
        console.log('Google auth callback params:', params);
        setError('No authentication tokens found');
        setStatus('Waiting for tokens...');
        // Give it a moment in case params are still loading
        setTimeout(() => {
          if (!params.access_token && !params['#access_token']) {
            setError('Please try signing in again');
            setTimeout(() => {
              router.replace('/(auth)/login');
            }, 3000);
          }
        }, 2000);
      }
    } catch (err) {
      console.error('Google auth callback error:', err);
      setError(err.message || 'An unexpected error occurred');
      setStatus('Sign-in failed');
      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 3000);
    }
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#0000ff" />
      <Text style={styles.status}>{status}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
  },
  status: {
    marginTop: 20,
    fontSize: 16,
    color: '#333',
  },
  error: {
    marginTop: 10,
    fontSize: 14,
    color: '#ff0000',
    textAlign: 'center',
  },
});

