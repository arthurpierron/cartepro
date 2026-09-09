import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import { api } from "../api/client";

import type { CachedUser, User } from "../types/user";

type AuthState =
    | { status: "loading" }
    | { status: "authenticated"; user: User }
    | { status: "unauthenticated" }
    | { status: "offline"; user: CachedUser }
    | { status: "offline-no-cache" };

interface AuthContextType {
    auth: AuthState;
    authenticate: (user: User) => void;
    deauthenticate: () => void;
    /** Persiste le solde du salarié dans le cache localStorage, pour qu'il
     * reste consultable hors ligne (cf. Dashboard.tsx). Sans effet si aucun
     * utilisateur n'est en cache. */
    updateCachedBalance: (balanceCents: number) => void;
    /** Dernier solde connu en cache, indépendamment du statut auth courant :
     * `auth.status` ne passe en "offline" qu'au chargement initial de l'app
     * (cf. checkAuth ci-dessous) — si la connexion tombe pendant que l'app
     * est déjà ouverte, `auth.status` reste "authenticated" (personne ne le
     * met à jour en direct). Le solde en cache doit donc être lisible sans
     * dépendre de ce statut. */
    getCachedBalance: () => number | undefined;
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
                        user: JSON.parse(cachedUser) as CachedUser,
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

    const updateCachedBalance = (balanceCents: number) => {
        const cachedUser = localStorage.getItem("user");
        if (!cachedUser) return;

        try {
            const user = JSON.parse(cachedUser) as CachedUser;
            localStorage.setItem("user", JSON.stringify({ ...user, balanceCents }));
        } catch {
            // Cache corrompu : rien à mettre à jour, une prochaine connexion réussie le régénère.
        }
    };

    const getCachedBalance = (): number | undefined => {
        const cachedUser = localStorage.getItem("user");
        if (!cachedUser) return undefined;

        try {
            return (JSON.parse(cachedUser) as CachedUser).balanceCents;
        } catch {
            return undefined;
        }
    };

    return (
        <AuthContext.Provider value={{ auth, authenticate, deauthenticate, updateCachedBalance, getCachedBalance }}>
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