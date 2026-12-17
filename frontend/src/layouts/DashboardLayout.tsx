
import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";

function DashboardLayout() {
    const { user, loading } = useAuth();

    if (loading) {
        return <p className="p-6">Loading...</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div
            style={{
                minHeight: "100vh",
                width: "100%",
                background: "#f1f5f9"
            }}
        >
            <Sidebar />

            <main
                style={{
                    marginLeft: "250px",
                    width: "calc(100% - 250px)",
                    minHeight: "100vh",
                    boxSizing: "border-box",
                    padding: "25px",
                    overflowX: "auto"
                }}
            >
                <Outlet />
            </main>
        </div>
    );
}

export default DashboardLayout;
