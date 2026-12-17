
import { useAuth } from "../../context/AuthContext";
import SubjectManagement from "../../components/subjects/SubjectManagement";

function TeacherDashboard() {
    const { user, hasPermission } = useAuth();

    return (
        <div className="min-h-screen bg-gray-100">

            {/* Welcome Section */}
            <div className="rounded-xl bg-white p-6 shadow-md mb-8">
                <h2 className="text-2xl font-semibold text-gray-800">
                    Welcome, {user?.fullname || "Teacher"}
                </h2>

                <p className="mt-2 text-gray-600">
                    You are logged in as Teacher.
                </p>
            </div>

            {/* Subject Management */}
            {hasPermission("subject.view") && (
                <SubjectManagement />
            )}

        </div>
    );
}

export default TeacherDashboard;
