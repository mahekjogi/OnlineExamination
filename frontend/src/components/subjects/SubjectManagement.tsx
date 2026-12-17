
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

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

    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [deletedSubjects, setDeletedSubjects] = useState<Subject[]>([]);
    const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [statusLoadingId, setStatusLoadingId] = useState<number | null>(null);
    const [restoreLoadingId, setRestoreLoadingId] = useState<number | null>(null);

    const canView = hasPermission("subjects.view");
    const canAdd = hasPermission("subjects.add");
    const canUpdate = hasPermission("subjects.update");
    const canDelete = hasPermission("subjects.delete");

    const getToken = () => localStorage.getItem("access_token");

    const getSubjects = useCallback(async () => {
        if (!canView) {
            setSubjects([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);

            const token = getToken();

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            const response = await fetch(
                "http://127.0.0.1:5000/api/subjects/",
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
                throw new Error(data.message || "Unable to load subjects");
            }

            const subjectList = Array.isArray(data.subjects)
                ? data.subjects
                : Array.isArray(data)
                    ? data
                    : [];

            setSubjects(
                subjectList.map((subject: Subject) => ({
                    ...subject,
                    name: subject.name || subject.subject_name || ""
                }))
            );

            setMessage("");
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load subjects"
            );
        } finally {
            setLoading(false);
        }
    }, [canView]);

    const getDeletedSubjects = useCallback(async () => {
        if (!canView || !canUpdate) {
            setDeletedSubjects([]);
            return;
        }

        try {
            const token = getToken();

            if (!token) {
                return;
            }

            const response = await fetch(
                "http://127.0.0.1:5000/api/subjects/deleted",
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
                    data.message || "Unable to load deleted subjects"
                );
            }

            const deletedList = Array.isArray(data.subjects)
                ? data.subjects
                : [];

            setDeletedSubjects(
                deletedList.map((subject: Subject) => ({
                    ...subject,
                    name: subject.name || subject.subject_name || ""
                }))
            );
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load deleted subjects"
            );
        }
    }, [canView, canUpdate]);

    const refreshSubjects = useCallback(async () => {
        await Promise.all([
            getSubjects(),
            getDeletedSubjects()
        ]);
    }, [getSubjects, getDeletedSubjects]);

    useEffect(() => {
        refreshSubjects();
    }, [refreshSubjects]);

    const handleAdd = async () => {
        setMessage("Subject added successfully!");
        await refreshSubjects();
    };

    const handleUpdate = async () => {
        setEditingSubject(null);
        setMessage("Subject updated successfully!");
        await refreshSubjects();
    };

    const handleDelete = async () => {
        setMessage("Subject deleted successfully!");
        await refreshSubjects();
    };

    const handleStatusChange = async (subject: Subject) => {
        if (!canUpdate) {
            setMessage("You do not have permission to update subjects.");
            return;
        }

        if (statusLoadingId !== null) {
            return;
        }

        const newStatus = !subject.is_active;

        try {
            const token = getToken();

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            setStatusLoadingId(subject.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/subjects/${subject.id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        is_active: newStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update subject status"
                );
            }

            // Update local state immediately.
            setSubjects((previousSubjects) =>
                previousSubjects.map((item) =>
                    item.id === subject.id
                        ? { ...item, is_active: newStatus }
                        : item
                )
            );

            setMessage(
                newStatus
                    ? "Subject activated successfully!"
                    : "Subject deactivated successfully!"
            );

            // Reload from backend to keep data synchronized.
            await refreshSubjects();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to update subject status"
            );
        } finally {
            setStatusLoadingId(null);
        }
    };

    const handleRestore = async (subject: Subject) => {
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

        try {
            const token = getToken();

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            setRestoreLoadingId(subject.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/subjects/${subject.id}/restore`,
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
                    data.message || "Unable to restore subject"
                );
            }

            setMessage("Subject restored successfully!");
            await refreshSubjects();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to restore subject"
            );
        } finally {
            setRestoreLoadingId(null);
        }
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

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <h2 className="mb-5 text-2xl font-bold text-gray-800">
                Subject Management
            </h2>

            {message && (
                <p className="mb-4 rounded bg-blue-100 p-3 text-blue-800">
                    {message}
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

                    {deletedSubjects.length === 0 ? (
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
