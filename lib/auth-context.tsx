"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { clearStoredAuth, getStoredAuth, persistAuth } from "@/lib/auth";

interface User {
  bio: string;
  location: any;
  id: string;
  name: string;
  phone_number: string;
  phoneNumber?: string; // 👈 add this optional alias
  email?: string;
  role?: string;
  verified?: boolean;
  templeId?: string;
  templeName?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const { token: storedToken, user: storedUser } = getStoredAuth();

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(storedUser);
    }

    setIsLoading(false);
  }, []);

  const login = (userData: User, authToken: string) => {
    console.log("🪔 Login function called with:", { userData, authToken });
    setUser(userData);
    setToken(authToken);
    persistAuth(userData, authToken);
    console.log("🙏 User state updated, user:", userData);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    clearStoredAuth();
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
