
import { useState, type FormEvent } from "react";
import { useAddSubject } from "../../hooks/subjects/useAddSubject";

interface Props {
    onAdd: () => void;
}

function AddSubject({ onAdd }: Props) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [message, setMessage] = useState("");

    const addSubjectMutation = useAddSubject();

    // Subject name validation
    const nameRegex = /^[\p{L}][\p{L}\p{N}\s&().+#-]*$/u;

    const handleAdd = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage("");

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

        addSubjectMutation.mutate(
            {
                subject_name: trimmedName,
                description: description.trim()
            },
            {
                onSuccess: () => {
                    setMessage("Subject added successfully!");
                    setName("");
                    setDescription("");
                    onAdd();
                },
                onError: (error) => {
                    console.error("Add subject error:", error);

                    setMessage(
                        error instanceof Error
                            ? error.message
                            : "Server is not responding."
                    );
                }
            }
        );
    };

    return (
        <form onSubmit={handleAdd} className="mb-6 space-y-3">
            <h3 className="text-lg font-semibold">
                Add New Subject
            </h3>

            <div>
                <label
                    htmlFor="subject-name"
                    className="mb-1 block text-sm font-medium text-gray-700"
                >
                    Subject Name <span className="text-red-500">*</span>
                </label>

                <input
                    id="subject-name"
                    type="text"
                    placeholder="Enter Subject Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-lg border p-3"
                />
            </div>

            <div>
                <label
                    htmlFor="subject-description"
                    className="mb-1 block text-sm font-medium text-gray-700"
                >
                    Subject Description{" "}
                    <span className="font-normal text-gray-500">
                        (Optional)
                    </span>
                </label>

                <textarea
                    id="subject-description"
                    placeholder="Enter Subject Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border p-3"
                />
            </div>

            <button
                type="submit"
                disabled={addSubjectMutation.isPending}
                className="rounded-lg bg-blue-600 px-6 py-3 text-white disabled:opacity-50"
            >
                {addSubjectMutation.isPending ? "Adding..." : "Add Subject"}
            </button>

            {message && (
                <p className="text-blue-600">{message}</p>
            )}
        </form>
    );
}

export default AddSubject;
