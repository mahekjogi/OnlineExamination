
import { useEffect, useState } from "react";

interface Result {
    id: number;
    attempt_id: number;
    user_id: number;
    exam_id: number;
    total_marks: number;
    obtained_marks: number;
    percentage: number;
    is_passed: boolean;
    created_at: string | null;
}

function ResultsManagement() {
    const [results, setResults] = useState<Result[]>([]);
    const [message, setMessage] = useState("Loading results...");
    const [loading, setLoading] = useState(true);

    const fetchResults = async () => {
        try {
            setLoading(true);
            setMessage("");

            const token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            const response = await fetch(
                "http://127.0.0.1:5000/api/results/",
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
                    data.message || "Unable to load results."
                );
            }

            setResults(
                Array.isArray(data.results) ? data.results : []
            );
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

    useEffect(() => {
        fetchResults();
    }, []);

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                    Results Management
                </h2>

                <button
                    onClick={fetchResults}
                    className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            <p className="mb-4 text-gray-600">
                Total Results: {results.length}
            </p>

            {loading && (
                <p className="text-blue-600">Loading results...</p>
            )}

            {!loading && message && (
                <p className="text-red-600">{message}</p>
            )}

            {!loading && !message && results.length === 0 && (
                <p className="text-gray-500">No results found.</p>
            )}

            {!loading && results.length > 0 && (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b bg-gray-100">
                                <th className="p-3">Result ID</th>
                                <th className="p-3">Student ID</th>
                                <th className="p-3">Exam ID</th>
                                <th className="p-3">Total Marks</th>
                                <th className="p-3">Obtained Marks</th>
                                <th className="p-3">Percentage</th>
                                <th className="p-3">Result</th>
                                <th className="p-3">Date</th>
                            </tr>
                        </thead>

                        <tbody>
                            {results.map((result) => (
                                <tr key={result.id} className="border-b">
                                    <td className="p-3">{result.id}</td>
                                    <td className="p-3">{result.user_id}</td>
                                    <td className="p-3">{result.exam_id}</td>
                                    <td className="p-3">{result.total_marks}</td>
                                    <td className="p-3">{result.obtained_marks}</td>
                                    <td className="p-3">
                                        {Number(result.percentage).toFixed(2)}%
                                    </td>
                                    <td className="p-3">
                                        <span className={
                                            result.is_passed
                                                ? "font-semibold text-green-600"
                                                : "font-semibold text-red-600"
                                        }>
                                            {result.is_passed ? "Passed" : "Failed"}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        {result.created_at
                                            ? new Date(result.created_at).toLocaleString()
                                            : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default ResultsManagement;
