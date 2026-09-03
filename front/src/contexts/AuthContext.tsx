import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import { api } from "../api/client";

import type { User } from "../types/user";

type AuthState =
    | { status: "loading" }
    | { status: "authenticated"; user: User }
    | { status: "unauthenticated" }
    | { status: "offline"; user: User }
    | { status: "offline-no-cache" };

interface AuthContextType {
    auth: AuthState;
    authenticate: (user: User) => void;
    deauthenticate: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [auth, setAuth] = useState<AuthState>({
        status: "loading",
    });

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const { data } = await api.get<User>("/auth/me");

                setAuth({
                    status: "authenticated",
                    user: data,
                });

                localStorage.setItem("user", JSON.stringify(data));
            } catch {
                const cachedUser = localStorage.getItem("user");

                if (!navigator.onLine && cachedUser) {
                    setAuth({
                        status: "offline",
                        user: JSON.parse(cachedUser),
                    });

                    return;
                }

                if (!navigator.onLine && !cachedUser) {
                    setAuth({
                        status: "offline-no-cache",
                    });

                    return;
                }

                setAuth({
                    status: "unauthenticated",
                });
            }
        };

        checkAuth();
    }, []);

    const authenticate = (user: User) => {
        localStorage.setItem("user", JSON.stringify(user));
        setAuth({
            status: "authenticated",
            user,
        });
    };

    const deauthenticate = () => {
        localStorage.removeItem("user");
        setAuth({ status: "unauthenticated" });
    };

    return (
        <AuthContext.Provider value={{ auth, authenticate, deauthenticate }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}