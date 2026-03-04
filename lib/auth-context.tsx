"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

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
    // Check for stored auth data on mount
    const storedToken = localStorage.getItem("temple_connect_token");
    const storedUser = localStorage.getItem("temple_connect_user");

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      // Also set cookie for middleware
      document.cookie = `temple_connect_token=${storedToken}; path=/; max-age=86400`;
    }
    setIsLoading(false);
  }, []);

  const login = (userData: User, authToken: string) => {
    console.log("🪔 Login function called with:", { userData, authToken });
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("temple_connect_token", authToken);
    localStorage.setItem("temple_connect_user", JSON.stringify(userData));
    // Also set cookie for middleware
    document.cookie = `temple_connect_token=${authToken}; path=/; max-age=86400`;
    console.log("🙏 User state updated, user:", userData);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("temple_connect_token");
    localStorage.removeItem("temple_connect_user");
    // Also clear cookie
    document.cookie =
      "temple_connect_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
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
