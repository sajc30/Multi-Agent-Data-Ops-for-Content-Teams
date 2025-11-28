'use client';

import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { createBrowserSupabaseClient } from '@/lib/supabase-browser';
import { useRouter, usePathname } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Routes where we should NOT auto-redirect even if logged in
const noRedirectRoutes = ['/reset-password', '/forgot-password'];

// Public routes that don't require authentication
const publicRoutes = ['/login', '/signup', '/forgot-password', '/reset-password'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createBrowserSupabaseClient();
  
  // Track if initial auth check is complete
  const initialAuthDone = useRef(false);
  // Track if user explicitly signed in (vs token refresh)
  const isExplicitSignIn = useRef(false);

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      initialAuthDone.current = true;
    };

    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Get current path at the time of the event
        const currentPath = window.location.pathname;
        const currentHash = window.location.hash;
        
        // Check if we're in a password recovery flow
        const isRecoveryFlow = currentHash.includes('type=recovery') || 
                              currentPath === '/reset-password' ||
                              sessionStorage.getItem('passwordRecovery') === 'true';

        if (event === 'PASSWORD_RECOVERY') {
          // User clicked password reset link
          sessionStorage.setItem('passwordRecovery', 'true');
          router.push('/reset-password');
        } else if (event === 'SIGNED_IN') {
          // Only redirect if:
          // 1. User explicitly signed in (from login page)
          // 2. NOT just a token refresh from returning to tab
          // 3. NOT in recovery flow
          const isOnAuthPage = currentPath === '/login' || currentPath === '/signup';
          
          if (isExplicitSignIn.current && !isRecoveryFlow) {
            isExplicitSignIn.current = false; // Reset the flag
            router.push('/');
          } else if (isOnAuthPage && !isRecoveryFlow && initialAuthDone.current) {
            // If somehow on auth page with a session, redirect
            router.push('/');
          }
          // Otherwise, don't redirect - user is just returning to their tab
        } else if (event === 'SIGNED_OUT') {
          sessionStorage.removeItem('passwordRecovery');
          router.push('/login');
        } else if (event === 'USER_UPDATED') {
          // Password was changed - clear recovery flag
          sessionStorage.removeItem('passwordRecovery');
        }
        // TOKEN_REFRESHED event - do nothing, let user stay on current page
      }
    );

    // Check for recovery token in URL on mount and set flag
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      sessionStorage.setItem('passwordRecovery', 'true');
    }

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, router]);

  // Redirect logic for route protection (only on initial load or explicit navigation)
  useEffect(() => {
    if (!loading && initialAuthDone.current) {
      const isPublicRoute = publicRoutes.includes(pathname);
      const isRecoveryFlow = sessionStorage.getItem('passwordRecovery') === 'true';
      
      if (!user && !isPublicRoute) {
        // Not logged in and trying to access protected route
        router.push('/login');
      } else if (user && pathname === '/login' && !isRecoveryFlow) {
        // Logged in on login page - redirect
        router.push('/');
      } else if (user && pathname === '/signup') {
        // Logged in on signup page - redirect
        router.push('/');
      }
      // Don't redirect away from reset-password or forgot-password
    }
  }, [user, loading, pathname, router]);

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || '',
        },
      },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    // Mark this as an explicit sign-in (user clicked login button)
    isExplicitSignIn.current = true;
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      isExplicitSignIn.current = false; // Reset on error
    }
    
    return { error: error as Error | null };
  };

  const signOut = async () => {
    sessionStorage.removeItem('passwordRecovery');
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut }}>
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
