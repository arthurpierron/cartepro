import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function AuthRedirect() {
    const { auth } = useAuth();

    console.log("AuthRedirect auth:", auth);

    if (auth.status === "loading") {
        return <p>Chargement...</p>;
    }

    if (auth.status === "unauthenticated") {
        return <Navigate to="/login" replace />;
    }

    if (auth.status === "offline-no-cache") {
        return <Navigate to="/offline-error" replace />;
    }

    if (
        auth.status === "authenticated" ||
        auth.status === "offline"
    ) {
        switch (auth.user.role) {
            case "employee":
                return <Navigate to="/employee" replace />;

            case "partner":
                return <Navigate to="/partner" replace />;

            case "admin":
                return <Navigate to="/admin" replace />;

            default:
                return <Navigate to="/login" replace />;
        }
    }

    return null;
}