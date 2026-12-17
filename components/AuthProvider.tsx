"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { nhost } from "@/lib/nhost";
import type { User } from "@nhost/nhost-js/auth";

type SignUpResult = {
  needsEmailVerification: boolean;
  user: User | null;
};

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const session = nhost.getUserSession();
    if (session?.user) {
      setUser(session.user);
      setLoading(false);
    } else if (session) {
      nhost.auth
        .getUser()
        .then((res) => {
          if (active) setUser(res.body);
        })
        .catch(() => {
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    const unsubscribe = nhost.sessionStorage.onChange((next) => {
      if (!active) return;
      setUser(next?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await nhost.auth.getUser();
      setUser(res.body);
      return res.body;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await nhost.auth.signInEmailPassword({ email, password });
    const session = res.body.session;
    if (!session) {
      throw new Error(
        "Sign in did not return a session. Check that your email is verified."
      );
    }
    const nextUser = session.user ?? (await nhost.auth.getUser()).body;
    setUser(nextUser);
    return nextUser;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const res = await nhost.auth.signUpEmailPassword({
        email,
        password,
        options: {
          displayName: displayName.trim() || undefined,
        },
      });
      const session = res.body.session;
      if (session?.user) {
        setUser(session.user);
        return { needsEmailVerification: false, user: session.user };
      }
      if (session) {
        const nextUser = (await nhost.auth.getUser()).body;
        setUser(nextUser);
        return { needsEmailVerification: false, user: nextUser };
      }
      return { needsEmailVerification: true, user: null };
    },
    []
  );

  const signOut = useCallback(async () => {
    const session = nhost.getUserSession();
    try {
      if (session) {
        await nhost.auth.signOut({ refreshToken: session.refreshToken });
      }
    } finally {
      nhost.clearSession();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut, refreshUser }),
    [user, loading, signIn, signUp, signOut, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
