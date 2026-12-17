
import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    type ReactNode
} from "react";

interface User {
    id?: number;
    fullname: string;
    email?: string;
    role: string;
}

interface AuthContextType {
    user: User | null;
    permissions: string[];
    loading: boolean;
    hasPermission: (permission: string) => boolean;
    refreshPermissions: () => Promise<boolean>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

function normalizeUser(rawUser: unknown): User | null {
    if (!rawUser || typeof rawUser !== "object") {
        return null;
    }

    const data = rawUser as Record<string, unknown>;
    const rawRole = data.role;

    const role =
        typeof rawRole === "string"
            ? rawRole
            : rawRole &&
                typeof rawRole === "object" &&
                "name" in rawRole &&
                typeof rawRole.name === "string"
                ? rawRole.name
                : "";

    if (!role) {
        return null;
    }

    return {
        id: typeof data.id === "number" ? data.id : undefined,
        fullname: typeof data.fullname === "string"
            ? data.fullname
            : "",
        email: typeof data.email === "string"
            ? data.email
            : "",
        role: role.toLowerCase()
    };
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(() => {
        const token = localStorage.getItem("access_token");
        const savedUser = localStorage.getItem("user");

        if (!token || !savedUser) {
            return null;
        }

        try {
            return normalizeUser(JSON.parse(savedUser));
        } catch {
            localStorage.removeItem("user");
            return null;
        }
    });

    const [permissions, setPermissions] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    const logout = useCallback(() => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");

        setUser(null);
        setPermissions([]);
        setLoading(false);
    }, []);

    const refreshPermissions = useCallback(
        async (): Promise<boolean> => {
            setLoading(true);

            const token = localStorage.getItem("access_token");
            const savedUser = localStorage.getItem("user");

            if (!token || !savedUser) {
                logout();
                return false;
            }

            let parsedUser: User | null;

            try {
                parsedUser = normalizeUser(JSON.parse(savedUser));
            } catch {
                logout();
                return false;
            }

            if (!parsedUser) {
                logout();
                return false;
            }

            setUser(parsedUser);

            try {
                const response = await fetch(
                    "http://127.0.0.1:5000/api/permissions/me",
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        }
                    }
                );

                if (response.status === 401) {
                    logout();
                    return false;
                }

                if (!response.ok) {
                    setPermissions([]);
                    return false;
                }

                const data = await response.json();

                if (
                    data.success !== true ||
                    !Array.isArray(data.permissions)
                ) {
                    setPermissions([]);
                    return false;
                }

                const validPermissions = data.permissions.filter(
                    (permission: unknown): permission is string =>
                        typeof permission === "string"
                );

                setPermissions(validPermissions);

                return true;

            } catch (error) {
                console.error("Permission loading error:", error);
                setPermissions([]);
                return false;

            } finally {
                setLoading(false);
            }
        },
        [logout]
    );

    const hasPermission = useCallback(
        (permission: string): boolean => {
            return permissions.includes(permission);
        },
        [permissions]
    );

    useEffect(() => {
        refreshPermissions();
    }, [refreshPermissions]);

    return (
        <AuthContext.Provider
            value={{
                user,
                permissions,
                loading,
                hasPermission,
                refreshPermissions,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
}
