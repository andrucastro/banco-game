import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Linking, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/subabase';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState('Verifying...');
  const [error, setError] = useState(null);

  useEffect(() => {
    handleAuthCallback();
  }, [params]);

  async function handleAuthCallback() {
    try {
      // Get access_token from params (works for both query params and hash)
      const accessToken = params.access_token || params['#access_token'];
      const refreshToken = params.refresh_token || params['#refresh_token'];
      const errorParam = params.error || params['#error'];

      // Check if we have access_token in the URL parameters
      if (accessToken) {
        // Exchange the token for a session
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken || undefined,
        });

        if (error) {
          console.error('Session error:', error);
          setError(error.message);
          setStatus('Verification failed');
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 3000);
          return;
        }

        if (data?.session) {
          setStatus('Email verified successfully! Redirecting...');
          // Wait a moment then redirect to home
          setTimeout(() => {
            router.replace('/(game)/home');
          }, 1500);
        } else {
          setError('Session not created');
          setStatus('Verification failed');
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 2000);
        }
      } else if (errorParam) {
        // Handle error from Supabase
        const errorDescription = params.error_description || params['#error_description'] || errorParam;
        setError(errorDescription);
        setStatus('Verification failed');
        setTimeout(() => {
          router.replace('/(auth)/login');
        }, 3000);
      } else {
        // No token found, check if we can get it from URL hash
        console.log('Callback params:', params);
        setError('No authentication token found in URL');
        setStatus('Waiting for token...');
        // Give it a moment in case params are still loading
        setTimeout(() => {
          if (!params.access_token && !params['#access_token']) {
            setError('Please click the link in your email again');
            setTimeout(() => {
              router.replace('/(auth)/login');
            }, 3000);
          }
        }, 2000);
      }
    } catch (err) {
      console.error('Callback error:', err);
      setError(err.message || 'An unexpected error occurred');
      setStatus('Verification failed');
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

