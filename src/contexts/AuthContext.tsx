import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import type { User } from "firebase/auth";
import {
  firebaseConfigured,
  register as registerWithFirebase,
  resetPassword as resetPasswordWithFirebase,
  signIn as signInWithFirebase,
  signOutCurrentUser,
  watchAuth,
} from "../firebase";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      watchAuth((currentUser) => {
        setUser(currentUser);
        setLoading(false);
      }),
    [],
  );

  const login = useCallback(
    (email: string, password: string) =>
      signInWithFirebase(email.trim(), password),
    [],
  );
  const register = useCallback(
    (email: string, password: string) =>
      registerWithFirebase(email.trim(), password),
    [],
  );
  const resetPassword = useCallback(
    (email: string) => resetPasswordWithFirebase(email.trim()),
    [],
  );
  const logout = useCallback(() => signOutCurrentUser(), []);

  const value = useMemo(
    () => ({ user, loading, configured: firebaseConfigured, login, register, resetPassword, logout }),
    [user, loading, login, register, resetPassword, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}

export type AuthErrorDetails = {
  code: string | null;
  message: string;
};

export function getAuthErrorDetails(
  error: unknown,
  action: "login" | "register" | "reset",
): AuthErrorDetails {
  const code =
    error && typeof error === "object" && "code" in error &&
    typeof error.code === "string"
      ? error.code
      : null;

  let message: string;
  switch (code) {
    case "auth/invalid-email":
      message = "Enter a valid email address.";
      break;
    case "auth/email-already-in-use":
      message = "An account with this email already exists. Sign in instead.";
      break;
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      message = "Choose a stronger password that meets the password requirements.";
      break;
    case "auth/wrong-password":
    case "auth/invalid-credential":
      message = "The email or password is incorrect.";
      break;
    case "auth/user-not-found":
      message = action === "reset" ? "No account was found for this email address." : "The email or password is incorrect.";
      break;
    case "auth/user-disabled":
      message = "This account has been disabled. Contact your administrator.";
      break;
    case "auth/too-many-requests":
      message = "Too many attempts. Wait a little and try again.";
      break;
    case "auth/network-request-failed":
      message = "A network error interrupted the request. Check your connection and retry.";
      break;
    case "auth/operation-not-allowed":
      message = "Email and password authentication is disabled for this Firebase project.";
      break;
    case "auth/unauthorized-domain":
      message = "This app domain is not authorized in Firebase Authentication. Add it under Authentication settings.";
      break;
    case "auth/invalid-api-key":
      message = "Firebase rejected the API key. Check that the web app config uses the correct project API key.";
      break;
    default: {
      if (error instanceof Error && error.message === "Firebase Authentication is not configured.") {
        message = "Authentication is not configured in this environment.";
      } else if (code) {
        message = action === "register"
          ? "Firebase rejected the registration request. Review the error code and Firebase project settings."
          : action === "reset"
            ? "Firebase could not send the password reset email. Review the error code and Firebase project settings."
            : "Firebase rejected the sign-in request. Review the error code and Firebase project settings.";
      } else {
        message = action === "register"
          ? "The registration request failed before Firebase returned an error code. Check your connection and Firebase configuration."
          : action === "reset"
            ? "The password reset request failed before Firebase returned an error code. Check your connection and Firebase configuration."
            : "The sign-in request failed before Firebase returned an error code. Check your connection and Firebase configuration.";
      }
    }
  }

  return { code, message };
}
