
import { useState } from "react";
import { useDeleteSubject } from "../../hooks/subjects/useDeleteSubject";

interface Props {
    id: number;
    onDelete: () => void;
}

function DeleteSubject({ id, onDelete }: Props) {
    const [message, setMessage] = useState("");

    const deleteSubjectMutation = useDeleteSubject();

    const handleDelete = () => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this subject?"
        );

        if (!confirmDelete) return;

        setMessage("");

        deleteSubjectMutation.mutate(id, {
            onSuccess: () => {
                onDelete();
            },
            onError: (error) => {
                console.error("Delete subject error:", error);

                setMessage(
                    error instanceof Error
                        ? error.message
                        : "Unable to delete subject"
                );
            }
        });
    };

    return (
        <div>
            <button
                type="button"
                onClick={handleDelete}
                disabled={deleteSubjectMutation.isPending}
                className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-50"
            >
                {deleteSubjectMutation.isPending ? "Deleting..." : "Delete"}
            </button>

            {message && (
                <p className="mt-2 text-sm text-red-600">
                    {message}
                </p>
            )}
        </div>
    );
}

export default DeleteSubject;
