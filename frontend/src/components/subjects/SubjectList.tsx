

import DeleteSubject from "./DeleteSubject";

interface Subject {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
    is_deleted: boolean;
}

interface Props {
    subjects: Subject[];
    canUpdate: boolean;
    canDelete: boolean;
    onEdit: (subject: Subject) => void;
    onDelete: () => void;
    onStatusChange: (subject: Subject) => void;
}

function SubjectList({
    subjects,
    canUpdate,
    canDelete,
    onEdit,
    onDelete,
    onStatusChange
}: Props) {
    const activeSubjects = subjects.filter(
        (subject) => subject.is_active && !subject.is_deleted
    );

    const inactiveSubjects = subjects.filter(
        (subject) => !subject.is_active && !subject.is_deleted
    );

    const renderSubject = (subject: Subject) => (
        <div
            key={subject.id}
            className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
        >
            <div>
                <h4 className="font-bold">{subject.name}</h4>

                <p className="text-gray-600">
                    {subject.description || "No description"}
                </p>

                <span
                    className={`mt-2 inline-block rounded px-3 py-1 text-sm font-semibold ${
                        subject.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                    }`}
                >
                    {subject.is_active ? "Active" : "Inactive"}
                </span>
            </div>

            {(canUpdate || canDelete) && (
                <div className="flex flex-wrap gap-2">
                    {canUpdate && (
                        <>
                            <button
                                type="button"
                                onClick={() => onEdit(subject)}
                                className="rounded-lg bg-yellow-500 px-4 py-2 text-white hover:bg-yellow-600"
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                onClick={() => onStatusChange(subject)}
                                className={`rounded-lg px-4 py-2 text-white ${
                                    subject.is_active
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-green-600 hover:bg-green-700"
                                }`}
                            >
                                {subject.is_active
                                    ? "Deactivate"
                                    : "Activate"}
                            </button>
                        </>
                    )}

                    {canDelete && (
                        <DeleteSubject
                            id={subject.id}
                            onDelete={onDelete}
                        />
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Active Subjects */}
            <section>
                <h3 className="mb-4 text-lg font-semibold text-gray-800">
                    Active Subjects ({activeSubjects.length})
                </h3>

                {activeSubjects.length > 0 ? (
                    activeSubjects.map(renderSubject)
                ) : (
                    <p className="rounded-lg bg-gray-50 p-4 text-gray-500">
                        No active subjects found.
                    </p>
                )}
            </section>

            {/* Inactive Subjects */}
            <section className="border-t pt-6">
                <h3 className="mb-4 text-lg font-semibold text-gray-800">
                    Inactive Subjects ({inactiveSubjects.length})
                </h3>

                {inactiveSubjects.length > 0 ? (
                    inactiveSubjects.map(renderSubject)
                ) : (
                    <p className="rounded-lg bg-gray-50 p-4 text-gray-500">
                        No inactive subjects found.
                    </p>
                )}
            </section>
        </div>
    );
}

export default SubjectList;
