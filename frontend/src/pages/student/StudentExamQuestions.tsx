
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

interface Question {
    id: number;
    question_text: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    marks: number;
}

interface Exam {
    id: number;
    exam_name: string;
    duration_minutes: number;
    total_questions: number;
    total_marks: number;
    passing_marks: number;
}

interface Attempt {
    id: number;
    started_at: string;
    answers: Record<string, string>;
    status: string;
}

interface Result {
    id: number;
    attempt_id: number;
    total_marks: number;
    obtained_marks: number;
    percentage: number;
    is_passed: boolean;
}

function parseBackendDate(date: string): number {
    const utcDate = /(?:Z|[+-]\d{2}:\d{2})$/i.test(date)
        ? date
        : `${date}Z`;

    return new Date(utcDate).getTime();
}

function formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds
    ).padStart(2, "0")}`;
}

function StudentExamQuestions() {
    const { examId } = useParams();

    const [exam, setExam] = useState<Exam | null>(null);
    const [attempt, setAttempt] = useState<Attempt | null>(null);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [result, setResult] = useState<Result | null>(null);

    const [loading, setLoading] = useState(false);
    const [started, setStarted] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [message, setMessage] = useState("");
    const [saveStatus, setSaveStatus] = useState("");

    const [remainingSeconds, setRemainingSeconds] = useState(0);

    const deadlineRef = useRef<number | null>(null);
    const submittingRef = useRef(false);

    const saveQueue = useRef<Promise<void>>(Promise.resolve());

    const token = localStorage.getItem("access_token");

    // --------------------------------------------------
    // START EXAM
    // --------------------------------------------------

    const startExam = async () => {
        if (!token) {
            setMessage("Please login first.");
            return;
        }

        if (!examId) {
            setMessage("Invalid exam.");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `http://127.0.0.1:5000/api/exam-attempts/start/${examId}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await response.json();

            // An expired attempt may already have been finalized.
            if (response.status === 409 && data.result) {
                setResult(data.result);
                setMessage(data.message || "Exam time has expired.");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to start exam.");
                return;
            }

            const currentAttempt: Attempt = data.attempt;
            const currentExam: Exam = data.exam;

            const startTime = parseBackendDate(
                currentAttempt.started_at
            );

            const deadline =
                startTime + currentExam.duration_minutes * 60 * 1000;

            const secondsLeft = Math.max(
                0,
                Math.ceil((deadline - Date.now()) / 1000)
            );

            setAttempt(currentAttempt);
            setExam(currentExam);

            setQuestions(
                Array.isArray(data.questions)
                    ? data.questions
                    : []
            );

            setAnswers(
                currentAttempt.answers &&
                typeof currentAttempt.answers === "object"
                    ? currentAttempt.answers
                    : {}
            );

            deadlineRef.current = deadline;

            setRemainingSeconds(secondsLeft);
            setStarted(true);

            if (secondsLeft <= 0) {
                setMessage("Exam time has expired.");
            }

        } catch {
            setMessage("Unable to connect to backend.");
        } finally {
            setLoading(false);
        }
    };

    // --------------------------------------------------
    // SUBMIT EXAM
    // --------------------------------------------------

    const submitExam = useCallback(
        async (
            currentAnswers: Record<string, string>,
            automatic = false
        ) => {
            if (!attempt || !token || submittingRef.current) {
                return;
            }

            if (!automatic) {
                const confirmed = window.confirm(
                    "Are you sure you want to submit your exam?"
                );

                if (!confirmed) {
                    return;
                }
            }

            submittingRef.current = true;
            setSubmitting(true);
            setMessage(
                automatic
                    ? "Time is over. Submitting your exam..."
                    : "Submitting your exam..."
            );

            try {
                // Wait for pending answer-save requests.
                await saveQueue.current;

                const response = await fetch(
                    `http://127.0.0.1:5000/api/exam-attempts/submit/${attempt.id}`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            answers: currentAnswers
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    setMessage(
                        data.message || "Unable to submit exam."
                    );
                    submittingRef.current = false;
                    setSubmitting(false);
                    return;
                }

                setResult(data.result);
                setAttempt(data.attempt);
                setStarted(false);
                setMessage(data.message || "Exam submitted successfully.");

            } catch {
                setMessage(
                    "Unable to submit exam. Please check your connection."
                );

                submittingRef.current = false;
                setSubmitting(false);
            }
        },
        [attempt, token]
    );

    // --------------------------------------------------
    // SAVE ANSWERS
    // --------------------------------------------------

    const handleAnswerChange = (
        questionId: number,
        answer: string
    ) => {
        if (!attempt || !token || submittingRef.current) {
            return;
        }

        const updatedAnswers = {
            ...answers,
            [String(questionId)]: answer
        };

        setAnswers(updatedAnswers);
        setSaveStatus("Saving...");

        saveQueue.current = saveQueue.current
            .then(async () => {
                const response = await fetch(
                    `http://127.0.0.1:5000/api/exam-attempts/save/${attempt.id}`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            answers: updatedAnswers
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    if (data.result) {
                        setResult(data.result);
                        setStarted(false);
                        setMessage(
                            data.message || "Exam time has expired."
                        );
                    }

                    throw new Error(
                        data.message || "Unable to save answers."
                    );
                }

                setSaveStatus("All answers saved");
            })
            .catch((error: Error) => {
                setSaveStatus(error.message);
            });
    };

    // --------------------------------------------------
    // EXAM TIMER
    // --------------------------------------------------

    useEffect(() => {
        if (!started || !deadlineRef.current || submittingRef.current) {
            return;
        }

        const updateTimer = () => {
            const secondsLeft = Math.max(
                0,
                Math.ceil(
                    (deadlineRef.current! - Date.now()) / 1000
                )
            );

            setRemainingSeconds(secondsLeft);

            if (secondsLeft <= 0) {
                void submitExam(answers, true);
            }
        };

        updateTimer();

        const timer = window.setInterval(
            updateTimer,
            1000
        );

        return () => {
            window.clearInterval(timer);
        };
    }, [started, answers, submitExam]);

    // --------------------------------------------------
    // RESULT SCREEN
    // --------------------------------------------------

    if (result) {
        return (
            <div className="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow">
                <h2 className="mb-6 text-center text-3xl font-bold">
                    Exam Result
                </h2>

                <div className="mb-6 text-center">
                    <p className="text-lg text-gray-600">
                        Your exam has been submitted.
                    </p>

                    <p
                        className={`mt-4 text-2xl font-bold ${
                            result.is_passed
                                ? "text-green-600"
                                : "text-red-600"
                        }`}
                    >
                        {result.is_passed ? "PASSED" : "FAILED"}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-gray-100 p-5 text-center">
                        <p className="text-sm text-gray-500">
                            Total Marks
                        </p>
                        <p className="text-2xl font-bold">
                            {result.total_marks}
                        </p>
                    </div>

                    <div className="rounded-lg bg-gray-100 p-5 text-center">
                        <p className="text-sm text-gray-500">
                            Obtained Marks
                        </p>
                        <p className="text-2xl font-bold">
                            {result.obtained_marks}
                        </p>
                    </div>

                    <div className="col-span-2 rounded-lg bg-gray-100 p-5 text-center">
                        <p className="text-sm text-gray-500">
                            Percentage
                        </p>
                        <p className="text-3xl font-bold">
                            {result.percentage}%
                        </p>
                    </div>
                </div>

                <p className="mt-5 text-center text-gray-600">
                    {message}
                </p>
            </div>
        );
    }

    // --------------------------------------------------
    // START SCREEN
    // --------------------------------------------------

    if (!started) {
        return (
            <div className="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow">
                <h2 className="mb-4 text-2xl font-bold">
                    Start Examination
                </h2>

                <p className="mb-6 text-gray-600">
                    Click the button below to start your examination.
                </p>

                {message && (
                    <p className="mb-4 text-red-600">
                        {message}
                    </p>
                )}

                <button
                    type="button"
                    onClick={startExam}
                    disabled={loading}
                    className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? "Starting..." : "Start Exam"}
                </button>
            </div>
        );
    }

    // --------------------------------------------------
    // EXAM SCREEN
    // --------------------------------------------------

    return (
        <div className="mx-auto max-w-4xl space-y-6 rounded-xl bg-white p-6 shadow">

            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
                <div>
                    <h2 className="text-2xl font-bold">
                        {exam?.exam_name}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Total Questions: {exam?.total_questions}
                        {" | "}
                        Total Marks: {exam?.total_marks}
                    </p>
                </div>

                <div
                    className={`rounded-lg px-5 py-3 text-center ${
                        remainingSeconds <= 60
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                    }`}
                >
                    <p className="text-xs font-semibold">
                        TIME LEFT
                    </p>

                    <p className="text-2xl font-bold tabular-nums">
                        {formatTime(remainingSeconds)}
                    </p>
                </div>
            </div>

            <div className="flex justify-between text-sm text-gray-600">
                <span>
                    Answered: {Object.keys(answers).length} / {questions.length}
                </span>

                <span>{saveStatus}</span>
            </div>

            {questions.map((question, index) => {
                const options = [
                    { key: "A", value: question.option_a },
                    { key: "B", value: question.option_b },
                    { key: "C", value: question.option_c },
                    { key: "D", value: question.option_d }
                ];

                return (
                    <div
                        key={question.id}
                        className="rounded-lg border p-5"
                    >
                        <div className="mb-4 flex justify-between gap-3">
                            <h3 className="font-bold">
                                Q{index + 1}. {question.question_text}
                            </h3>

                            <span className="whitespace-nowrap text-sm text-gray-500">
                                {question.marks} Marks
                            </span>
                        </div>

                        <div className="space-y-3">
                            {options.map((option) => (
                                <label
                                    key={option.key}
                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                                        answers[String(question.id)] === option.key
                                            ? "border-blue-600 bg-blue-50"
                                            : "border-gray-200 hover:bg-gray-50"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name={`question-${question.id}`}
                                        value={option.key}
                                        checked={
                                            answers[String(question.id)] === option.key
                                        }
                                        onChange={() =>
                                            handleAnswerChange(
                                                question.id,
                                                option.key
                                            )
                                        }
                                        disabled={submitting}
                                        className="mt-1"
                                    />

                                    <span>
                                        <strong>{option.key}.</strong>{" "}
                                        {option.value}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                );
            })}

            {message && (
                <p className="text-center text-blue-600">
                    {message}
                </p>
            )}

            <button
                type="button"
                onClick={() => void submitExam(answers)}
                disabled={submitting || questions.length === 0}
                className="w-full rounded-lg bg-green-600 px-6 py-4 font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {submitting ? "Submitting..." : "Submit Examination"}
            </button>
        </div>
    );
}

export default StudentExamQuestions;
