
import { useAuth } from "../../context/AuthContext";

function AdminDashboard() {
    const { user } = useAuth();

    return (
        <div className="min-h-screen">
            <div className="bg-white rounded-xl shadow-md p-6 mb-8">
                <h2 className="text-2xl font-semibold text-gray-800">
                    Welcome, {user?.fullname || "Admin"}
                </h2>

                <p className="text-gray-600 mt-2">
                    You are logged in as Administrator.
                </p>
            </div>
        </div>
    );
}

export default AdminDashboard;
