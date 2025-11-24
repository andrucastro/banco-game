import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/subabase';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
	const [session, setSession] = useState(null);
	const [profile, setProfile] = useState(null);
	const [isLoading, setIsLoading] = useState(true);

	// Fetch the session once, and subscribe to auth state changes
	useEffect(() => {
		const fetchSession = async () => {
			setIsLoading(true);
			const {
				data: { session },
				error,
			} = await supabase.auth.getSession();

			if (error) {
				console.error('Error fetching session:', error);
			}

			setSession(session);
			setIsLoading(false);
		};

		fetchSession();

		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			console.log('Auth state changed:', { event: _event, session });
			setSession(session);
		});

		// Cleanup subscription on unmount
		return () => {
			subscription.unsubscribe();
		};
	}, []);

	// Fetch the profile when the session changes (optional - remove if you don't have a profiles table)
	useEffect(() => {
		const fetchProfile = async () => {
			if (session) {
				setIsLoading(true);
				try {
					const { data, error } = await supabase
						.from('profiles')
						.select('*')
						.eq('id', session.user.id)
						.single();

					if (error) {
						console.error('Error fetching profile:', error);
						setProfile(null);
					} else {
						setProfile(data);
					}
				} catch (error) {
					console.error('Error fetching profile:', error);
					setProfile(null);
				}
				setIsLoading(false);
			} else {
				setProfile(null);
				setIsLoading(false);
			}
		};

		fetchProfile();
	}, [session]);

	return (
		<AuthContext.Provider
			value={{
				session,
				isLoading,
				profile,
				isLoggedIn: session != null && session != undefined,
				user: session?.user || null,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
};

export { AuthContext, AuthProvider };