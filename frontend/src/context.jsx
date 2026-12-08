
import React, {
  createContext,
  useContext,
  useMemo,
  useState
} from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('medislot-session')) || {
          user: null,
          token: null,
          role: null
        }
      );
    } catch {
      return {
        user: null,
        token: null,
        role: null
      };
    }
  });

  const login = (data) => {
    const next = {
      user: data.user,
      token: data.token,
      role: data.user.role
    };

    setSession(next);
    localStorage.setItem('medislot-session', JSON.stringify(next));
  };

  const logout = () => {
    setSession({
      user: null,
      token: null,
      role: null
    });

    localStorage.removeItem('medislot-session');
  };

  const value = useMemo(
    () => ({
      ...session,
      login,
      logout
    }),
    [session]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
