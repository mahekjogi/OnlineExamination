
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface Exam {
    id: number;
    exam_name: string;
    subject_id: number;
    subject_name: string | null;
    total_questions: number;
    total_marks: number;
    passing_marks: number;
    duration_minutes: number;
    is_active: boolean;
}

function StudentExams() {
    const [exams, setExams] = useState<Exam[]>([]);
    const [message, setMessage] = useState("Loading exams...");
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    useEffect(() => {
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
                    throw new Error(
                        data.message || "Unable to load exams"
                    );
                }

                const examList: Exam[] = Array.isArray(data)
                    ? data
                    : Array.isArray(data.exams)
                        ? data.exams
                        : [];

                setExams(examList);
                setMessage("");
            } catch (error) {
                setMessage(
                    error instanceof Error
                        ? error.message
                        : "Unable to connect to backend."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchExams();
    }, []);

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <h2 className="mb-6 text-2xl font-bold">
                Available Exams
            </h2>

            {message && (
                <p className="mb-4 text-blue-600">{message}</p>
            )}

            {!loading && exams.length > 0 && (
                <div className="space-y-4">
                    {exams.map((exam) => (
                        <div
                            key={exam.id}
                            className="rounded-xl border p-6"
                        >
                            <h3 className="text-xl font-bold">
                                {exam.exam_name}
                            </h3>

                            <p className="mt-2 text-gray-600">
                                Subject: {exam.subject_name || "Unknown"}
                            </p>

                            <p className="mt-1 text-gray-600">
                                Total Questions: {exam.total_questions}
                            </p>

                            <p className="mt-1 text-gray-600">
                                Total Marks: {exam.total_marks}
                            </p>

                            <p className="mt-1 text-gray-600">
                                Passing Marks: {exam.passing_marks}
                            </p>

                            <p className="mt-1 text-gray-600">
                                Duration: {exam.duration_minutes} minutes
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        `/student/exams/${exam.id}/questions`
                                    )
                                }
                                className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white"
                            >
                                View Exam
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {!loading && exams.length === 0 && !message && (
                <p className="text-gray-500">
                    No active exams available.
                </p>
            )}
        </div>
    );
}

export default StudentExams;
