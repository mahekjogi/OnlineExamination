
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
    children: ReactNode;
    permission?: string;
    allowedRoles?: string[];
    denyRoles?: string[];
}

function ProtectedRoute({
    children,
    permission,
    allowedRoles,
    denyRoles = []
}: ProtectedRouteProps) {

    const {
        user,
        loading,
        permissions,
        hasPermission
    } = useAuth();

    const token = localStorage.getItem("access_token");

    if (loading) {
        return <p className="p-6">Loading...</p>;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    const roleName = user.role.toLowerCase();

    // Permissions must load successfully
    if (permissions.length === 0) {
        return <Navigate to="/unauthorized" replace />;
    }

    // Deny specific roles
    if (
        denyRoles
            .map(role => role.toLowerCase())
            .includes(roleName)
    ) {
        return <Navigate to="/unauthorized" replace />;
    }

    // Allow only specified roles
    if (
        allowedRoles &&
        !allowedRoles
            .map(role => role.toLowerCase())
            .includes(roleName)
    ) {
        return <Navigate to="/unauthorized" replace />;
    }

    // Check permission
    if (permission && !hasPermission(permission)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <>{children}</>;
}

export default ProtectedRoute;
