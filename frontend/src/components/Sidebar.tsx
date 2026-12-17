
import { NavLink, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    BookOpen,
    FileText,
    CircleHelp,
    Settings,
    Users,
    ShieldCheck,
    ClipboardList,
    LogOut,
    Files
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { useAuth } from "../context/AuthContext";

interface MenuItem {
    name: string;
    path: string;
    permission: string;
    icon: LucideIcon;
}

const menuItems: MenuItem[] = [
    {
        name: "Dashboard",
        path: "/dashboard",
        permission: "dashboard.view",
        icon: LayoutDashboard
    },
    {
        name: "Subjects",
        path: "/subjects",
        permission: "subjects.view",
        icon: BookOpen
    },
    {
        name: "Exams",
        path: "/exams",
        permission: "exams.view",
        icon: FileText
    },
    {
        name: "Questions",
        path: "/questions",
        permission: "questions.view",
        icon: CircleHelp
    },
    {
        name: "Role Management",
        path: "/admin/roles",
        permission: "roles.view",
        icon: Settings
    },
    {
        name: "User Management",
        path: "/admin/users",
        permission: "users.view",
        icon: Users
    },
    {
        name: "Pages",
        path: "/admin/pages",
        permission: "pages.view",
        icon: Files
    },
    {
        name: "Role Permission Management",
        path: "/admin/role-permissions",
        permission: "permissions.view",
        icon: ShieldCheck
    }
];

function Sidebar() {
    const { user, hasPermission, logout } = useAuth();
    const navigate = useNavigate();

    const roleName =
        typeof user?.role === "string"
            ? user.role.toLowerCase()
            : (user?.role as { name?: string } | undefined)?.name?.toLowerCase();

    const isStudent = roleName === "student";

    // Show only pages for which the logged-in user has view permission.
    const allowedMenus: MenuItem[] = menuItems.filter((item) =>
        hasPermission(item.permission)
    );

    // Results menu changes according to the user's role.
    if (hasPermission("results.view")) {
        allowedMenus.push({
            name: isStudent ? "My Results" : "Results Management",
            path: isStudent ? "/student/my-results" : "/admin/results",
            permission: "results.view",
            icon: ClipboardList
        });
    }

    const handleLogout = () => {
        logout();

        navigate("/login", {
            replace: true
        });
    };

    return (
        <aside
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "250px",
                height: "100vh",
                overflowY: "auto",
                overflowX: "hidden",
                background: "#172033",
                color: "#ffffff",
                padding: "20px",
                boxSizing: "border-box",
                zIndex: 1000,
                display: "flex",
                flexDirection: "column"
            }}
        >
            <h2
                style={{
                    marginBottom: "8px",
                    fontSize: "21px",
                    fontWeight: 700,
                    flexShrink: 0
                }}
            >
                Online Examination
            </h2>

            <div
                style={{
                    fontSize: "14px",
                    color: "#cbd5e1",
                    marginBottom: "25px",
                    lineHeight: "1.7",
                    flexShrink: 0
                }}
            >
                <div>{user?.fullname}</div>

                <div style={{ textTransform: "capitalize" }}>
                    {roleName}
                </div>
            </div>

            <nav
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    flex: 1
                }}
            >
                {allowedMenus.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            style={({ isActive }) => ({
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                padding: "12px",
                                borderRadius: "7px",
                                color: "#ffffff",
                                textDecoration: "none",
                                background: isActive
                                    ? "#334155"
                                    : "transparent",
                                transition: "background 0.2s ease",
                                flexShrink: 0
                            })}
                        >
                            <Icon
                                size={20}
                                strokeWidth={2}
                                style={{ flexShrink: 0 }}
                            />

                            <span style={{ fontSize: "14px" }}>
                                {item.name}
                            </span>
                        </NavLink>
                    );
                })}
            </nav>

            <button
                type="button"
                onClick={handleLogout}
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                    width: "100%",
                    marginTop: "30px",
                    padding: "12px",
                    background: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "7px",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: 600,
                    flexShrink: 0
                }}
            >
                <LogOut size={19} strokeWidth={2} />
                Logout
            </button>
        </aside>
    );
}

export default Sidebar;
