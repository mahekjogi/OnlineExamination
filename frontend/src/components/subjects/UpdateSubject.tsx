
import { useEffect, useState, type FormEvent } from "react";

interface Subject {
    id: number;
    name: string;
    subject_name?: string;
    description: string;
}

interface Props {
    subject: Subject;
    onUpdate: () => void;
    onCancel: () => void;
}

function UpdateSubject({ subject, onUpdate, onCancel }: Props) {
    const [name, setName] = useState(
        subject.name || subject.subject_name || ""
    );

    const [description, setDescription] = useState(
        subject.description || ""
    );

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Allows names like C#, C++, C Programming and Math 101.
    // The name must start with a letter.
    const nameRegex = /^[\p{L}][\p{L}\p{N}\s&().+#-]*$/u;

    useEffect(() => {
        setName(subject.name || subject.subject_name || "");
        setDescription(subject.description || "");
        setMessage("");
    }, [subject]);

    const handleUpdate = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const token = localStorage.getItem("access_token");

        if (!token) {
            setMessage("Please login first.");
            return;
        }

        const trimmedName = name.trim();

        if (!trimmedName) {
            setMessage("Subject name is required.");
            return;
        }

        if (!nameRegex.test(trimmedName)) {
            setMessage(
                "Subject name must start with a letter. Only letters, numbers, spaces and symbols (&, (), ., +, #, -) are allowed."
            );
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/subjects/${subject.id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        subject_name: trimmedName,
                        description: description.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update subject"
                );
            }

            onUpdate();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to update subject"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <form
            onSubmit={handleUpdate}
            className="mb-6 space-y-3 rounded-xl border p-5"
        >
            <h3 className="text-lg font-semibold">
                Update Subject
            </h3>

            <div>
                <label
                    htmlFor="update-subject-name"
                    className="mb-1 block text-sm font-medium text-gray-700"
                >
                    Subject Name <span className="text-red-500">*</span>
                </label>

                <input
                    id="update-subject-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Subject Name"
                    required
                    className="w-full rounded-lg border p-3"
                />
            </div>

            <div>
                <label
                    htmlFor="update-subject-description"
                    className="mb-1 block text-sm font-medium text-gray-700"
                >
                    Description{" "}
                    <span className="font-normal text-gray-500">
                        (Optional)
                    </span>
                </label>

                <textarea
                    id="update-subject-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description"
                    className="w-full rounded-lg border p-3"
                />
            </div>

            {message && (
                <p className="text-red-600">{message}</p>
            )}

            <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
            >
                {loading ? "Updating..." : "Update Subject"}
            </button>

            <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="ml-3 rounded-lg bg-gray-500 px-6 py-3 text-white hover:bg-gray-600"
            >
                Cancel
            </button>
        </form>
    );
}

export default UpdateSubject;
