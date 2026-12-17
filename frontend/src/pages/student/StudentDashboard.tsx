
import { useAuth } from "../../context/AuthContext";

function StudentDashboard() {
    const { user } = useAuth();

    return (
        <div className="min-h-screen bg-gray-100">
            <div className="rounded-xl bg-white p-6 shadow-md">
                <h2 className="text-2xl font-bold text-gray-800">
                    Welcome, {user?.fullname || "Student"}
                </h2>

                <p className="mt-2 text-gray-600">
                    You are logged in as Student.
                </p>
            </div>
        </div>
    );
}

export default StudentDashboard;
