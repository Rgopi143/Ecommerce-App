import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authApi } from '../lib/api';

interface User {
  id: string;
  email: string;
}

interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  phone: string;
  is_admin: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: { token: string } | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<{ token: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing token in localStorage
    const token = localStorage.getItem('token');
    if (token) {
      try {
        // Decode JWT token to get user info (simple base64 decode)
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userData: User = {
          id: payload.id,
          email: payload.email,
        };
        setUser(userData);
        setSession({ token });
        // Load profile from token data
        setProfile({
          id: payload.id,
          email: payload.email,
          full_name: payload.full_name || '',
          avatar_url: '',
          phone: '',
          is_admin: payload.is_admin || false,
        });
      } catch (error) {
        console.error('Error parsing token:', error);
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const data = await authApi.signup(email, password, fullName);
      
      if (data.token && data.user) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        setSession({ token: data.token });
        setProfile({
          id: data.user.id,
          email: data.user.email,
          full_name: data.user.full_name || fullName,
          avatar_url: '',
          phone: '',
          is_admin: false,
        });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const data = await authApi.signin(email, password);
      
      if (data.token && data.user) {
        localStorage.setItem('token', data.token);
        setUser(data.user);
        setSession({ token: data.token });
        setProfile({
          id: data.user.id,
          email: data.user.email,
          full_name: data.user.full_name || '',
          avatar_url: '',
          phone: '',
          is_admin: data.user.is_admin || false,
        });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('token');
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('No user logged in') };

    try {
      // Profile updates would need a separate API endpoint
      // For now, just update local state
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
