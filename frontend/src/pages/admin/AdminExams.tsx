
import { useEffect, useState } from "react";

interface Exam {
    id: number;
    title?: string;
    exam_name?: string;
    subject_id: number;
    total_marks: number;
    pass_marks?: number;
    passing_marks?: number;
    is_active: boolean;
}

function AdminExams() {
    const [exams, setExams] = useState<Exam[]>([]);
    const [message, setMessage] = useState("Loading exams...");
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const fetchExams = async () => {
        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            const response = await fetch(
                "http://127.0.0.1:5000/api/exams/",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to load exams");
                return;
            }

            setExams(
                Array.isArray(data.exams) ? data.exams : []
            );

            setMessage("");
        } catch {
            setMessage("Unable to connect to backend.");
        }
    };

    useEffect(() => {
        fetchExams();
    }, []);

    const handleStatusChange = async (exam: Exam) => {
        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            setUpdatingId(exam.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/exams/${exam.id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        is_active: !exam.is_active
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(
                    data.message || "Unable to update exam status."
                );
                return;
            }

            setExams((previousExams) =>
                previousExams.map((item) =>
                    item.id === exam.id
                        ? { ...item, is_active: !exam.is_active }
                        : item
                )
            );

            setMessage("Exam status updated successfully.");
        } catch {
            setMessage("Unable to connect to backend.");
        } finally {
            setUpdatingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <h2 className="mb-6 text-2xl font-bold">
                All Exams
            </h2>

            {message && (
                <p className="mb-4 text-blue-600">
                    {message}
                </p>
            )}

            <div className="space-y-4">
                {exams.map((exam) => (
                    <div
                        key={exam.id}
                        className="rounded-xl bg-white p-6 shadow"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-xl font-bold">
                                {exam.exam_name || exam.title || `Exam ${exam.id}`}
                            </h3>

                            <span
                                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                                    exam.is_active
                                        ? "bg-green-100 text-green-700"
                                        : "bg-red-100 text-red-700"
                                }`}
                            >
                                {exam.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>

                        <p className="mt-3 text-gray-600">
                            Exam ID: {exam.id}
                        </p>

                        <p className="text-gray-600">
                            Subject ID: {exam.subject_id}
                        </p>

                        <p className="text-gray-600">
                            Total Marks: {exam.total_marks}
                        </p>

                        <p className="text-gray-600">
                            Passing Marks: {
                                exam.passing_marks ?? exam.pass_marks ?? 0
                            }
                        </p>

                        <button
                            onClick={() => handleStatusChange(exam)}
                            disabled={updatingId === exam.id}
                            className={`mt-4 rounded-lg px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                                exam.is_active
                                    ? "bg-red-600 hover:bg-red-700"
                                    : "bg-green-600 hover:bg-green-700"
                            }`}
                        >
                            {updatingId === exam.id
                                ? "Updating..."
                                : exam.is_active
                                    ? "Deactivate"
                                    : "Activate"}
                        </button>
                    </div>
                ))}
            </div>

            {!message && exams.length === 0 && (
                <p>No exams found.</p>
            )}
        </div>
    );
}

export default AdminExams;
