import React, { createContext, useState, useContext, ReactNode } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  const login = async (email: string, password: string) => {
    // Mock authentication - In production, this would call your API
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

    // Mock user data
    const mockUser: User = {
      id: '1',
      name: 'John Doe',
      email: email,
      avatar: 'https://via.placeholder.com/150',
      isPremium: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setUser(mockUser);
  };

  const signup = async (name: string, email: string, password: string) => {
    // Mock signup - In production, this would call your API
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

    // Mock user data
    const mockUser: User = {
      id: '1',
      name: name,
      email: email,
      avatar: 'https://via.placeholder.com/150',
      isPremium: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setUser(mockUser);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
