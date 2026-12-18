
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

import { useSubjects } from "../../hooks/subjects/useSubjects";
import { useSubjectStatus } from "../../hooks/subjects/useSubjectStatus";
import { useRestoreSubject } from "../../hooks/subjects/useRestoreSubject";

import AddSubject from "./AddSubject";
import UpdateSubject from "./UpdateSubject";
import SubjectList from "./SubjectList";

interface Subject {
    id: number;
    name: string;
    subject_name?: string;
    description: string;
    is_active: boolean;
    is_deleted: boolean;
}

function SubjectManagement() {
    const { hasPermission } = useAuth();

    const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
    const [message, setMessage] = useState("");

    const [statusLoadingId, setStatusLoadingId] = useState<number | null>(null);
    const [restoreLoadingId, setRestoreLoadingId] = useState<number | null>(null);

    const canView = hasPermission("subjects.view");
    const canAdd = hasPermission("subjects.add");
    const canUpdate = hasPermission("subjects.update");
    const canDelete = hasPermission("subjects.delete");

    // Fetch subjects using TanStack Query
    const {
        subjects,
        deletedSubjects,
        loading,
        error,
    } = useSubjects(canView);

    // Status mutation
    const statusMutation = useSubjectStatus();

    // Restore mutation
    const restoreMutation = useRestoreSubject();

    const handleAdd = () => {
        setMessage("Subject added successfully!");
    };

    const handleUpdate = () => {
        setEditingSubject(null);
        setMessage("Subject updated successfully!");
    };

    const handleDelete = () => {
        setMessage("Subject deleted successfully!");
    };

    // Activate / Deactivate subject
    const handleStatusChange = (subject: Subject) => {
        if (!canUpdate) {
            setMessage("You do not have permission to update subjects.");
            return;
        }

        if (statusMutation.isPending) {
            return;
        }

        const newStatus = !subject.is_active;

        setStatusLoadingId(subject.id);
        setMessage("");

        statusMutation.mutate(
            {
                id: subject.id,
                is_active: newStatus,
            },
            {
                onSuccess: () => {
                    setMessage(
                        newStatus
                            ? "Subject activated successfully!"
                            : "Subject deactivated successfully!"
                    );
                },
                onError: (error) => {
                    console.error("Subject status error:", error);

                    setMessage(
                        error instanceof Error
                            ? error.message
                            : "Unable to update subject status"
                    );
                },
                onSettled: () => {
                    setStatusLoadingId(null);
                },
            }
        );
    };

    // Restore deleted subject
    const handleRestore = (subject: Subject) => {
        if (!canUpdate) {
            setMessage("You do not have permission to restore subjects.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to restore "${subject.name}"?`
        );

        if (!confirmed) {
            return;
        }

        setRestoreLoadingId(subject.id);
        setMessage("");

        restoreMutation.mutate(subject.id, {
            onSuccess: () => {
                setMessage("Subject restored successfully!");
            },
            onError: (error) => {
                console.error("Restore subject error:", error);

                setMessage(
                    error instanceof Error
                        ? error.message
                        : "Unable to restore subject"
                );
            },
            onSettled: () => {
                setRestoreLoadingId(null);
            },
        });
    };

    if (!canView) {
        return (
            <div className="rounded-xl bg-white p-6 shadow">
                <h2 className="text-xl font-bold text-red-600">
                    Access Denied
                </h2>

                <p className="mt-2 text-gray-600">
                    You do not have permission to view subjects.
                </p>
            </div>
        );
    }

    const displayMessage =
        message ||
        (error instanceof Error ? error.message : "");

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <h2 className="mb-5 text-2xl font-bold text-gray-800">
                Subject Management
            </h2>

            {displayMessage && (
                <p className="mb-4 rounded bg-blue-100 p-3 text-blue-800">
                    {displayMessage}
                </p>
            )}

            {canUpdate && editingSubject && (
                <UpdateSubject
                    subject={editingSubject}
                    onUpdate={handleUpdate}
                    onCancel={() => setEditingSubject(null)}
                />
            )}

            {canAdd && !editingSubject && (
                <AddSubject onAdd={handleAdd} />
            )}

            <div className="mt-6">
                {loading ? (
                    <p className="py-4 text-gray-500">
                        Loading subjects...
                    </p>
                ) : (
                    <SubjectList
                        subjects={subjects}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        onEdit={(subject) => {
                            if (!canUpdate) return;

                            setEditingSubject(subject);
                            setMessage("");
                        }}
                        onDelete={handleDelete}
                        onStatusChange={handleStatusChange}
                    />
                )}
            </div>

            {canUpdate && (
                <div className="mt-10 border-t pt-6">
                    <h3 className="mb-4 text-xl font-semibold text-gray-800">
                        Deleted Subjects
                    </h3>

                    {loading ? (
                        <p className="py-4 text-gray-500">
                            Loading deleted subjects...
                        </p>
                    ) : deletedSubjects.length === 0 ? (
                        <p className="rounded-lg bg-gray-50 p-4 text-gray-500">
                            No deleted subjects found.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                    <tr className="border-b bg-gray-100">
                                        <th className="p-3">ID</th>
                                        <th className="p-3">Subject Name</th>
                                        <th className="p-3">Description</th>
                                        <th className="p-3">Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {deletedSubjects.map((subject) => (
                                        <tr
                                            key={subject.id}
                                            className="border-b"
                                        >
                                            <td className="p-3">
                                                {subject.id}
                                            </td>

                                            <td className="p-3 font-medium">
                                                {subject.name}
                                            </td>

                                            <td className="p-3">
                                                {subject.description || "-"}
                                            </td>

                                            <td className="p-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRestore(subject)
                                                    }
                                                    disabled={
                                                        restoreLoadingId === subject.id
                                                    }
                                                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {restoreLoadingId === subject.id
                                                        ? "Restoring..."
                                                        : "Restore"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default SubjectManagement;
