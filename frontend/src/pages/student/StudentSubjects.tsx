
import { useEffect, useState } from "react";

interface Subject {
    id: number;
    name: string;
    description: string;
}

function StudentSubjects() {
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [message, setMessage] = useState("Loading subjects...");

    useEffect(() => {
        const fetchSubjects = async () => {
            try {
                const token = localStorage.getItem("access_token");

                const response = await fetch(
                    "http://127.0.0.1:5000/api/subjects/",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    setMessage(data.message || "Unable to load subjects");
                    return;
                }

                setSubjects(Array.isArray(data) ? data : data.subjects || []);
                setMessage("");
            } catch {
                setMessage("Unable to connect to backend.");
            }
        };

        fetchSubjects();
    }, []);

    return (
        <div className="min-h-screen bg-gray-100">
            <h2 className="mb-6 text-2xl font-bold">
                Available Subjects
            </h2>

            {message && (
                <p className="mb-4 text-blue-600">{message}</p>
            )}

            <div className="space-y-4">
                {subjects.map((subject) => (
                    <div
                        key={subject.id}
                        className="rounded-xl bg-white p-5 shadow"
                    >
                        <h3 className="text-lg font-bold">
                            {subject.name}
                        </h3>

                        <p className="mt-2 text-gray-600">
                            {subject.description || "No description"}
                        </p>
                    </div>
                ))}
            </div>

            {!message && subjects.length === 0 && (
                <p>No subjects found.</p>
            )}
        </div>
    );
}

export default StudentSubjects;
