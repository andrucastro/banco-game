import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Linking } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/subabase';

export default function EmailConfirm() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState('Verifying your email...');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    handleEmailConfirmation();
  }, [params]);

  async function handleEmailConfirmation() {
    try {
      // Get tokens from URL parameters
      const accessToken = params.access_token || params['#access_token'];
      const refreshToken = params.refresh_token || params['#refresh_token'];
      const errorParam = params.error || params['#error'];

      if (errorParam) {
        const errorDescription = params.error_description || params['#error_description'] || errorParam;
        setError(errorDescription);
        setStatus('Email confirmation failed');
        return;
      }

      if (accessToken) {
        // Exchange the token for a session (this verifies the email)
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken || undefined,
        });

        if (error) {
          console.error('Confirmation error:', error);
          setError(error.message);
          setStatus('Email confirmation failed');
          return;
        }

        if (data?.session) {
          // Email is now confirmed!
          setSuccess(true);
          setStatus('Email confirmed successfully!');
          
          // The session is created, but we'll show a message that they can log in on their app
          // For web users, they might want to stay logged in on web
          // For mobile confirmation via web, the session won't transfer, which is fine
        }
      } else {
        // No token found
        setError('No confirmation token found. Please click the link in your email again.');
        setStatus('Waiting for confirmation token...');
      }
    } catch (err) {
      console.error('Confirmation error:', err);
      setError(err.message || 'An unexpected error occurred');
      setStatus('Email confirmation failed');
    }
  }

  return (
    <View style={styles.container}>
      {!success && !error && (
        <ActivityIndicator size="large" color="#0000ff" />
      )}
      
      {success && (
        <View style={styles.successContainer}>
          <Text style={styles.checkmark}>✓</Text>
          <Text style={styles.successTitle}>Email Confirmed!</Text>
          <Text style={styles.successMessage}>
            Your email has been successfully verified. You can now log in on any device using your email and password.
          </Text>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Confirmation Failed</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <Text style={styles.helpText}>
            Please try clicking the link in your email again, or contact support if the problem persists.
          </Text>
        </View>
      )}

      {!success && !error && (
        <Text style={styles.status}>{status}</Text>
      )}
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
  successContainer: {
    alignItems: 'center',
    maxWidth: 400,
  },
  checkmark: {
    fontSize: 64,
    color: '#4CAF50',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  errorContainer: {
    alignItems: 'center',
    maxWidth: 400,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ff0000',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#ff0000',
    textAlign: 'center',
    marginBottom: 12,
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  status: {
    marginTop: 20,
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
});

