
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";

interface Exam {
    id: number;
    exam_name: string;
    subject_id: number;
    total_questions: number;
    total_marks: number;
    passing_marks: number;
    duration_minutes: number;
    is_active: boolean;
}

interface Subject {
    id: number;
    subject_name: string;
}

function ExamManagement() {
    const { hasPermission } = useAuth();

    const [exams, setExams] = useState<Exam[]>([]);
    const [deletedExams, setDeletedExams] = useState<Exam[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);

    const [examName, setExamName] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [totalQuestions, setTotalQuestions] = useState("");
    const [totalMarks, setTotalMarks] = useState("");
    const [passingMarks, setPassingMarks] = useState("");
    const [durationMinutes, setDurationMinutes] = useState("");

    const [editingId, setEditingId] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
    const [restoringId, setRestoringId] = useState<number | null>(null);

    const canAdd = hasPermission("exams.add");
    const canUpdate = hasPermission("exams.update");
    const canDelete = hasPermission("exams.delete");

    const token = localStorage.getItem("access_token");

    const loadData = useCallback(async () => {
        try {
            setLoading(true);

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            const headers = {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            };

            const [examResponse, subjectResponse] = await Promise.all([
                fetch("http://127.0.0.1:5000/api/exams/", { headers }),
                fetch("http://127.0.0.1:5000/api/subjects/", { headers })
            ]);

            const examData = await examResponse.json();
            const subjectData = await subjectResponse.json();

            if (!examResponse.ok) {
                throw new Error(examData.message || "Unable to load exams");
            }

            if (!subjectResponse.ok) {
                throw new Error(subjectData.message || "Unable to load subjects");
            }

            setExams(
                Array.isArray(examData.exams)
                    ? examData.exams
                    : Array.isArray(examData)
                        ? examData
                        : []
            );

            setSubjects(
                Array.isArray(subjectData.subjects)
                    ? subjectData.subjects
                    : Array.isArray(subjectData)
                        ? subjectData
                        : []
            );

            setMessage("");
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load data"
            );
        } finally {
            setLoading(false);
        }
    }, [token]);

    const loadDeletedExams = useCallback(async () => {
        try {
            if (!token) return;

            const response = await fetch(
                "http://127.0.0.1:5000/api/exams/deleted",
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
                    data.message || "Unable to load deleted exams"
                );
            }

            setDeletedExams(
                Array.isArray(data.exams)
                    ? data.exams
                    : Array.isArray(data)
                        ? data
                        : []
            );
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load deleted exams"
            );
        }
    }, [token]);

    const refreshAll = useCallback(async () => {
        await Promise.all([
            loadData(),
            loadDeletedExams()
        ]);
    }, [loadData, loadDeletedExams]);

    useEffect(() => {
        refreshAll();
    }, [refreshAll]);

    const resetForm = () => {
        setExamName("");
        setSubjectId("");
        setTotalQuestions("");
        setTotalMarks("");
        setPassingMarks("");
        setDurationMinutes("");
        setEditingId(null);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!token) {
            setMessage("Please login first.");
            return;
        }

        const selectedSubject = Number(subjectId);
        const questions = Number(totalQuestions);
        const total = Number(totalMarks);
        const passing = Number(passingMarks);
        const duration = Number(durationMinutes);

        if (
            !examName.trim() ||
            !subjectId ||
            !totalQuestions ||
            !totalMarks ||
            !passingMarks ||
            !durationMinutes
        ) {
            setMessage("Please fill all fields.");
            return;
        }

        if (!Number.isInteger(questions) || questions <= 0) {
            setMessage("Total questions must be greater than zero.");
            return;
        }

        if (!Number.isFinite(total) || total <= 0) {
            setMessage("Total marks must be greater than zero.");
            return;
        }

        if (!Number.isFinite(passing) || passing < 0 || passing > total) {
            setMessage("Passing marks must be between 0 and total marks.");
            return;
        }

        if (!Number.isInteger(duration) || duration <= 0) {
            setMessage("Duration must be greater than zero.");
            return;
        }

        if (!Number.isInteger(selectedSubject) || selectedSubject <= 0) {
            setMessage("Please select a valid subject.");
            return;
        }

        const isEditing = editingId !== null;

        if (isEditing && !canUpdate) {
            setMessage("You do not have permission to update exams.");
            return;
        }

        if (!isEditing && !canAdd) {
            setMessage("You do not have permission to add exams.");
            return;
        }

        try {
            setSaving(true);
            setMessage("");

            const response = await fetch(
                isEditing
                    ? `http://127.0.0.1:5000/api/exams/${editingId}`
                    : "http://127.0.0.1:5000/api/exams/",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        exam_name: examName.trim(),
                        subject_id: selectedSubject,
                        total_questions: questions,
                        total_marks: total,
                        passing_marks: passing,
                        duration_minutes: duration
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save exam");
            }

            resetForm();

            setMessage(
                isEditing
                    ? "Exam updated successfully!"
                    : "Exam created successfully!"
            );

            await refreshAll();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to save exam"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (exam: Exam) => {
        if (!canUpdate) return;

        setEditingId(exam.id);
        setExamName(exam.exam_name);
        setSubjectId(String(exam.subject_id));
        setTotalQuestions(String(exam.total_questions));
        setTotalMarks(String(exam.total_marks));
        setPassingMarks(String(exam.passing_marks));
        setDurationMinutes(String(exam.duration_minutes));
        setMessage("");
    };

    const handleStatusChange = async (exam: Exam) => {
        if (!canUpdate || !token || updatingStatusId !== null) return;

        try {
            setUpdatingStatusId(exam.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/exams/${exam.id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        is_active: !exam.is_active
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update exam status"
                );
            }

            setMessage("Exam status updated successfully!");
            await refreshAll();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to update exam status"
            );
        } finally {
            setUpdatingStatusId(null);
        }
    };

    const handleDelete = async (id: number) => {
        if (!canDelete || !token || deletingId !== null) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this exam?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/exams/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to delete exam"
                );
            }

            setMessage("Exam deleted successfully!");

            if (editingId === id) {
                resetForm();
            }

            await refreshAll();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete exam"
            );
        } finally {
            setDeletingId(null);
        }
    };

    const handleRestore = async (exam: Exam) => {
        if (!canUpdate || !token || restoringId !== null) return;

        const confirmed = window.confirm(
            `Are you sure you want to restore "${exam.exam_name}"?`
        );

        if (!confirmed) return;

        try {
            setRestoringId(exam.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/exams/${exam.id}/restore`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to restore exam"
                );
            }

            setMessage("Exam restored successfully!");
            await refreshAll();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to restore exam"
            );
        } finally {
            setRestoringId(null);
        }
    };

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <h2 className="mb-5 text-2xl font-bold text-gray-800">
                Exam Management
            </h2>

            {message && (
                <p className="mb-4 rounded bg-blue-100 p-3 text-blue-800">
                    {message}
                </p>
            )}

            {(canAdd || canUpdate) && (
                <form
                    onSubmit={handleSubmit}
                    className="mb-8 space-y-4 rounded-lg border p-5"
                >
                    <h3 className="text-lg font-semibold">
                        {editingId !== null ? "Update Exam" : "Create New Exam"}
                    </h3>

                    <input
                        type="text"
                        placeholder="Exam Name"
                        value={examName}
                        onChange={(e) => setExamName(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    />

                    <select
                        value={subjectId}
                        onChange={(e) => setSubjectId(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    >
                        <option value="">Select Subject</option>

                        {subjects.map((subject) => (
                            <option key={subject.id} value={subject.id}>
                                {subject.subject_name}
                            </option>
                        ))}
                    </select>

                    <input
                        type="number"
                        min="1"
                        placeholder="Total Questions"
                        value={totalQuestions}
                        onChange={(e) => setTotalQuestions(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    />

                    <input
                        type="number"
                        min="1"
                        placeholder="Total Marks"
                        value={totalMarks}
                        onChange={(e) => setTotalMarks(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    />

                    <input
                        type="number"
                        min="0"
                        placeholder="Passing Marks"
                        value={passingMarks}
                        onChange={(e) => setPassingMarks(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    />

                    <input
                        type="number"
                        min="1"
                        placeholder="Duration (Minutes)"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        required
                        className="w-full rounded-lg border p-3"
                    />

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-6 py-3 text-white disabled:opacity-50"
                        >
                            {saving
                                ? "Saving..."
                                : editingId !== null
                                    ? "Update Exam"
                                    : "Create Exam"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-lg bg-gray-500 px-6 py-3 text-white"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            )}

            <h3 className="mb-4 text-lg font-semibold">
                Available Exams ({exams.length})
            </h3>

            {loading ? (
                <p className="text-gray-500">Loading exams...</p>
            ) : exams.length === 0 ? (
                <p className="text-gray-500">No exams found.</p>
            ) : (
                <div className="space-y-4">
                    {exams.map((exam) => {
                        const subject = subjects.find(
                            (item) => item.id === exam.subject_id
                        );

                        return (
                            <div
                                key={exam.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
                            >
                                <div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h4 className="font-bold">
                                            {exam.exam_name}
                                        </h4>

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

                                    <p className="text-gray-600">
                                        Subject: {subject?.subject_name || "Unknown"}
                                    </p>

                                    <p className="text-gray-600">
                                        Total Questions: {exam.total_questions}
                                    </p>

                                    <p className="text-gray-600">
                                        Total Marks: {exam.total_marks}
                                    </p>

                                    <p className="text-gray-600">
                                        Passing Marks: {exam.passing_marks}
                                    </p>

                                    <p className="text-gray-600">
                                        Duration: {exam.duration_minutes} minutes
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {canUpdate && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(exam)}
                                                className="rounded-lg bg-yellow-500 px-4 py-2 text-white"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(exam)}
                                                disabled={updatingStatusId !== null}
                                                className={`rounded-lg px-4 py-2 text-white disabled:opacity-50 ${
                                                    exam.is_active
                                                        ? "bg-orange-600"
                                                        : "bg-green-600"
                                                }`}
                                            >
                                                {updatingStatusId === exam.id
                                                    ? "Updating..."
                                                    : exam.is_active
                                                        ? "Deactivate"
                                                        : "Activate"}
                                            </button>
                                        </>
                                    )}

                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(exam.id)}
                                            disabled={deletingId !== null}
                                            className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-50"
                                        >
                                            {deletingId === exam.id
                                                ? "Deleting..."
                                                : "Delete"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {canUpdate && (
                <div className="mt-10 border-t pt-6">
                    <h3 className="mb-4 text-xl font-semibold text-gray-800">
                        Deleted Exams ({deletedExams.length})
                    </h3>

                    {deletedExams.length === 0 ? (
                        <p className="rounded-lg bg-gray-50 p-4 text-gray-500">
                            No deleted exams found.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {deletedExams.map((exam) => {
                                const subject = subjects.find(
                                    (item) => item.id === exam.subject_id
                                );

                                return (
                                    <div
                                        key={exam.id}
                                        className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-200 p-4"
                                    >
                                        <div>
                                            <h4 className="font-bold text-gray-800">
                                                {exam.exam_name}
                                            </h4>

                                            <p className="text-gray-600">
                                                Subject: {subject?.subject_name || "Unknown"}
                                            </p>

                                            <p className="text-gray-600">
                                                Total Marks: {exam.total_marks}
                                            </p>

                                            <p className="text-gray-600">
                                                Duration: {exam.duration_minutes} minutes
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleRestore(exam)}
                                            disabled={restoringId !== null}
                                            className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {restoringId === exam.id
                                                ? "Restoring..."
                                                : "Restore"}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default ExamManagement;
