import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/subabase';
import { Button, Text, useTheme, Layout } from 'react-native-rapi-ui';
import { useAuth } from '../../contexts/AuthProvider';

async function onSignOutButtonPress(router) {
  const { error } = await supabase.auth.signOut();
  
  if (error) {
    console.error('Error signing out:', error);
    Alert.alert('Error', error.message);
  } else {
    // Redirect to login after successful sign out
    router.replace('/(auth)/login');
  }
}

export default function Home() {
  const router = useRouter();
  const { session, isLoading, isLoggedIn, user } = useAuth();
  const { isDarkmode } = useTheme();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    await onSignOutButtonPress(router);
    setLoading(false);
  };

  if (isLoading) {
    return (
      <Layout>
        <View style={styles.container}>
          <Text>Loading...</Text>
        </View>
      </Layout>
    );
  }

  return (
    <Layout>
      <View style={styles.container}>
        <Text size="h2" style={styles.title}>Welcome!</Text>
        
        {user && (
          <View style={styles.userInfo}>
            <Text size="md" style={styles.label}>Logged in as:</Text>
            <Text size="md" style={styles.email}>{user.email}</Text>
          </View>
        )}

        <Button
          text={loading ? "Signing out..." : "Sign out"}
          onPress={handleSignOut}
          style={styles.signOutButton}
          disabled={loading}
        />
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: 30,
    textAlign: 'center',
  },
  userInfo: {
    marginBottom: 30,
    alignItems: 'center',
  },
  label: {
    marginBottom: 5,
    opacity: 0.7,
  },
  email: {
    fontWeight: 'bold',
  },
  signOutButton: {
    marginTop: 20,
    minWidth: 200,
  },
});

