
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";

interface Exam {
    id: number;
    exam_name: string;
    total_questions: number;
    total_marks: number;
}

interface Question {
    id: number;
    exam_id: number;
    question_text: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_answer?: string;
    marks: number;
    is_active: boolean;
}

const API = "http://127.0.0.1:5000/api";

function QuestionManagement() {
    const { hasPermission } = useAuth();

    const [exams, setExams] = useState<Exam[]>([]);
    const [selectedExam, setSelectedExam] = useState("");
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [questionText, setQuestionText] = useState("");
    const [optionA, setOptionA] = useState("");
    const [optionB, setOptionB] = useState("");
    const [optionC, setOptionC] = useState("");
    const [optionD, setOptionD] = useState("");
    const [correctAnswer, setCorrectAnswer] = useState("A");
    const [marks, setMarks] = useState("1");

    const canView = hasPermission("questions.view");
    const canAdd = hasPermission("questions.add");
    const canUpdate = hasPermission("questions.update");
    const canDelete = hasPermission("questions.delete");

    const token = localStorage.getItem("access_token");

    const loadExams = useCallback(async () => {
        try {
            const response = await fetch(`${API}/exams/`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Failed to load exams");
            }

            setExams((data.exams || []).filter((exam: Exam) => exam.id));
        } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to load exams");
        }
    }, [token]);

    const loadQuestions = useCallback(async () => {
        if (!selectedExam) {
            setQuestions([]);
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `${API}/questions/exam/${selectedExam}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Failed to load questions");
            }

            setQuestions(data.questions || []);
        } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to load questions");
        } finally {
            setLoading(false);
        }
    }, [selectedExam, token]);

    useEffect(() => {
        if (canView) {
            loadExams();
        }
    }, [canView, loadExams]);

    useEffect(() => {
        loadQuestions();
    }, [loadQuestions]);

    const resetForm = () => {
        setEditingId(null);
        setQuestionText("");
        setOptionA("");
        setOptionB("");
        setOptionC("");
        setOptionD("");
        setCorrectAnswer("A");
        setMarks("1");
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedExam) {
            alert("Please select an exam");
            return;
        }

        setSaving(true);

        const payload = {
            question_text: questionText.trim(),
            option_a: optionA.trim(),
            option_b: optionB.trim(),
            option_c: optionC.trim(),
            option_d: optionD.trim(),
            correct_answer: correctAnswer,
            marks: Number(marks),
        };

        try {
            const url = editingId
                ? `${API}/questions/${editingId}`
                : `${API}/questions/exam/${selectedExam}`;

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Question save failed");
            }

            alert(data.message);
            resetForm();
            await loadQuestions();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Question save failed");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (question: Question) => {
        setEditingId(question.id);
        setQuestionText(question.question_text);
        setOptionA(question.option_a);
        setOptionB(question.option_b);
        setOptionC(question.option_c);
        setOptionD(question.option_d);
        setCorrectAnswer(question.correct_answer || "A");
        setMarks(String(question.marks));

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleStatusChange = async (question: Question) => {
        const newStatus = !question.is_active;

        try {
            const response = await fetch(
                `${API}/questions/${question.id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ is_active: newStatus }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Status update failed");
            }

            alert(data.message || "Question status updated successfully");
            await loadQuestions();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Status update failed");
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this question?")) {
            return;
        }

        try {
            const response = await fetch(`${API}/questions/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Question deletion failed");
            }

            alert(data.message);
            await loadQuestions();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Question deletion failed");
        }
    };

    if (!canView) {
        return <div className="p-6">You do not have permission to view questions.</div>;
    }

    return (
        <div className="p-6">
            <h1 className="mb-6 text-2xl font-bold">Question Management</h1>

            <div className="mb-6">
                <label className="mb-2 block font-medium">Select Exam</label>
                <select
                    value={selectedExam}
                    onChange={(event) => {
                        setSelectedExam(event.target.value);
                        resetForm();
                    }}
                    className="w-full rounded border p-2"
                >
                    <option value="">Select an exam</option>
                    {exams.map((exam) => (
                        <option key={exam.id} value={exam.id}>
                            {exam.exam_name}
                        </option>
                    ))}
                </select>
            </div>

            {selectedExam && (editingId ? canUpdate : canAdd) && (
                <form onSubmit={handleSubmit} className="mb-8 space-y-4 rounded border p-5">
                    <h2 className="text-xl font-semibold">
                        {editingId ? "Update Question" : "Add Question"}
                    </h2>

                    <div>
                        <label className="mb-1 block">Question</label>
                        <textarea
                            required
                            value={questionText}
                            onChange={(event) => setQuestionText(event.target.value)}
                            className="w-full rounded border p-2"
                            rows={3}
                        />
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block">Option A</label>
                            <input required value={optionA} onChange={(event) => setOptionA(event.target.value)} className="w-full rounded border p-2" />
                        </div>
                        <div>
                            <label className="mb-1 block">Option B</label>
                            <input required value={optionB} onChange={(event) => setOptionB(event.target.value)} className="w-full rounded border p-2" />
                        </div>
                        <div>
                            <label className="mb-1 block">Option C</label>
                            <input required value={optionC} onChange={(event) => setOptionC(event.target.value)} className="w-full rounded border p-2" />
                        </div>
                        <div>
                            <label className="mb-1 block">Option D</label>
                            <input required value={optionD} onChange={(event) => setOptionD(event.target.value)} className="w-full rounded border p-2" />
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block">Correct Answer</label>
                            <select
                                value={correctAnswer}
                                onChange={(event) => setCorrectAnswer(event.target.value)}
                                className="w-full rounded border p-2"
                            >
                                <option value="A">Option A</option>
                                <option value="B">Option B</option>
                                <option value="C">Option C</option>
                                <option value="D">Option D</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block">Marks</label>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={marks}
                                onChange={(event) => setMarks(event.target.value)}
                                className="w-full rounded border p-2"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
                        >
                            {saving ? "Saving..." : editingId ? "Update Question" : "Add Question"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded bg-gray-500 px-5 py-2 text-white"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            )}

            <h2 className="mb-4 text-xl font-semibold">Questions List</h2>

            {loading ? (
                <p>Loading questions...</p>
            ) : !selectedExam ? (
                <p>Please select an exam to view questions.</p>
            ) : questions.length === 0 ? (
                <p>No questions found for this exam.</p>
            ) : (
                <div className="space-y-4">
                    {questions.map((question, index) => (
                        <div key={question.id} className="rounded border p-4">
                            <div className="mb-3 flex flex-wrap justify-between gap-3">
                                <h3 className="font-semibold">
                                    Q{index + 1}. {question.question_text}
                                </h3>
                                <span className="text-sm">Marks: {question.marks}</span>
                            </div>

                            <div className="grid gap-2 md:grid-cols-2">
                                <p>A. {question.option_a}</p>
                                <p>B. {question.option_b}</p>
                                <p>C. {question.option_c}</p>
                                <p>D. {question.option_d}</p>
                            </div>

                            {question.correct_answer && (
                                <p className="mt-3 text-sm font-medium">
                                    Correct Answer: {question.correct_answer}
                                </p>
                            )}

                            <div className="mt-3">
                                <span className={`rounded px-3 py-1 text-sm ${
                                    question.is_active
                                        ? "bg-green-100 text-green-800"
                                        : "bg-gray-200 text-gray-700"
                                }`}>
                                    {question.is_active ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-3">
                                {canUpdate && (
                                    <>
                                        <button
                                            onClick={() => handleEdit(question)}
                                            className="rounded bg-yellow-500 px-4 py-2 text-white"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => handleStatusChange(question)}
                                            className={`rounded px-4 py-2 text-white ${
                                                question.is_active
                                                    ? "bg-gray-600"
                                                    : "bg-green-600"
                                            }`}
                                        >
                                            {question.is_active ? "Make Inactive" : "Make Active"}
                                        </button>
                                    </>
                                )}

                                {canDelete && (
                                    <button
                                        onClick={() => handleDelete(question.id)}
                                        className="rounded bg-red-600 px-4 py-2 text-white"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default QuestionManagement;
