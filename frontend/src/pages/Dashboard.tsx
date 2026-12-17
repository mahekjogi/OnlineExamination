
import { useAuth } from "../context/AuthContext";

function Dashboard() {
    const { user, permissions } = useAuth();

    const pageCount = permissions.filter(
        (permission) => permission.endsWith(".view")
    ).length;

    return (
        <div>
            <h1 style={{
                fontSize: "28px",
                marginBottom: "8px",
                color: "#172033"
            }}>
                Dashboard
            </h1>

            <p style={{
                color: "#64748b",
                marginBottom: "25px"
            }}>
                Welcome, {user?.fullname}
            </p>

            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "20px"
            }}>
                <div style={{
                    background: "#ffffff",
                    padding: "22px",
                    borderRadius: "10px"
                }}>
                    <h3>Welcome</h3>
                    <p>{user?.fullname}</p>
                </div>

                <div style={{
                    background: "#ffffff",
                    padding: "22px",
                    borderRadius: "10px"
                }}>
                    <h3>Your Role</h3>
                    <p style={{ textTransform: "capitalize" }}>
                        {user?.role}
                    </p>
                </div>

                <div style={{
                    background: "#ffffff",
                    padding: "22px",
                    borderRadius: "10px"
                }}>
                    <h3>Accessible Pages</h3>
                    <p>{pageCount}</p>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
