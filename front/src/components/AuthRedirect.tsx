import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

import Loading from "../pages/Loading";

export function AuthRedirect() {
    const { auth } = useAuth();
    const { pathname } = useLocation();

    console.log("AuthRedirect auth:", auth);

    const publicPaths = ["/login", "/register/partner", "/register/employee", "/forgot-password"];

    if (auth.status === "unauthenticated" && publicPaths.includes(pathname)) {
        return null;
    }

    switch (auth.status) {
        case "loading":
            return <Loading />;

        case "unauthenticated":
            return <Navigate to="/login" replace />;

        case "offline-no-cache":
            return <Navigate to="/offline-error" replace />;

        case "authenticated":
        case "offline":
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
        default:
            return null;
    }
}