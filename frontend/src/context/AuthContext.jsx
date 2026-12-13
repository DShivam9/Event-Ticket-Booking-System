import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  clearStoredSession,
  loadStoredSession,
  loginUserAccount,
  registerUserAccount,
  saveStoredSession,
} from "../api/apiClient.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessionState, setSessionState] = useState(() => loadStoredSession());

  const login = useCallback(async (email, password) => {
    const response = await loginUserAccount(email, password);
    saveStoredSession(response.access_token, response.user);
    setSessionState({
      accessToken: response.access_token,
      user: response.user,
    });
    return response.user;
  }, []);

  const registerAndLogin = useCallback(async (fullName, email, password) => {
    await registerUserAccount(fullName, email, password);
    const response = await loginUserAccount(email, password);
    saveStoredSession(response.access_token, response.user);
    setSessionState({
      accessToken: response.access_token,
      user: response.user,
    });
    return response.user;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSessionState(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setSessionState(null);
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  const contextValue = {
    accessToken: sessionState ? sessionState.accessToken : null,
    currentUser: sessionState ? sessionState.user : null,
    isAuthenticated: Boolean(sessionState && sessionState.accessToken),
    isAdmin: Boolean(
      sessionState &&
        sessionState.user &&
        sessionState.user.role === "admin"
    ),
    login,
    registerAndLogin,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return context;
}
