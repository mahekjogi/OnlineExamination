
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";

interface Role {
    id: number;
    name: string;
    description: string | null;
    is_system: boolean;
    is_active: boolean;
    is_deleted: boolean;
    created_at: string;
    updated_at: string;
}

// Role name must start with a letter.
// Numbers are allowed only at the end.
// English and Gujarati/Unicode letters are supported.
const ROLE_NAME_PATTERN = /^\p{L}[\p{L} ]*\d*$/u;

const hasLetter = (value: string): boolean => {
    return /\p{L}/u.test(value);
};

const validateRoleName = (value: string): boolean => {
    return ROLE_NAME_PATTERN.test(value.trim());
};

function RoleManagement() {
    const { hasPermission } = useAuth();

    const [roles, setRoles] = useState<Role[]>([]);
    const [roleName, setRoleName] = useState("");
    const [description, setDescription] = useState("");

    const [editingId, setEditingId] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const canAdd = hasPermission("roles.add");
    const canUpdate = hasPermission("roles.update");
    const canDelete = hasPermission("roles.delete");

    const token = localStorage.getItem("access_token");

    const loadRoles = useCallback(async () => {
        try {
            setLoading(true);

            if (!token) {
                setMessage("Please login first.");
                return;
            }

            const response = await fetch(
                "http://127.0.0.1:5000/api/roles/",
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
                throw new Error(data.message || "Unable to load roles");
            }

            setRoles(
                Array.isArray(data.roles) ? data.roles : []
            );

            setMessage("");
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load roles"
            );
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadRoles();
    }, [loadRoles]);

    const resetForm = () => {
        setRoleName("");
        setDescription("");
        setEditingId(null);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!token) {
            setMessage("Please login first.");
            return;
        }

        const trimmedRoleName = roleName.trim();
        const trimmedDescription = description.trim();

        // Role name is required.
        if (!trimmedRoleName) {
            setMessage("Role name is required.");
            return;
        }

        // Validate role name format.
        if (!validateRoleName(trimmedRoleName)) {
            setMessage(
                "Role name must start with a letter. Numbers are allowed only at the end. Special characters are not allowed."
            );
            return;
        }

        // Maximum length.
        if (trimmedRoleName.length > 50) {
            setMessage("Role name cannot exceed 50 characters.");
            return;
        }

        // Description validation remains unchanged.
        if (
            trimmedDescription &&
            !hasLetter(trimmedDescription)
        ) {
            setMessage(
                "Description must contain at least one letter. Numbers only are not allowed."
            );
            return;
        }

        const isEditing = editingId !== null;

        if (isEditing && !canUpdate) {
            setMessage("You do not have permission to update roles.");
            return;
        }

        if (!isEditing && !canAdd) {
            setMessage("You do not have permission to add roles.");
            return;
        }

        try {
            setSaving(true);
            setMessage("");

            const response = await fetch(
                isEditing
                    ? `http://127.0.0.1:5000/api/roles/${editingId}`
                    : "http://127.0.0.1:5000/api/roles/",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: trimmedRoleName,
                        description: trimmedDescription || null
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save role");
            }

            resetForm();

            setMessage(
                isEditing
                    ? "Role updated successfully!"
                    : "Role created successfully!"
            );

            await loadRoles();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to save role"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (role: Role) => {
        if (!canUpdate || role.is_system) return;

        setEditingId(role.id);
        setRoleName(role.name);
        setDescription(role.description || "");
        setMessage("");
    };

    const handleDelete = async (role: Role) => {
        if (!canDelete || !token || deletingId !== null) return;

        if (role.is_system) {
            setMessage("System roles cannot be deleted.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete the role "${role.name}"?`
        );

        if (!confirmed) return;

        try {
            setDeletingId(role.id);
            setMessage("");

            const response = await fetch(
                `http://127.0.0.1:5000/api/roles/${role.id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete role");
            }

            if (editingId === role.id) {
                resetForm();
            }

            setMessage("Role deleted successfully!");

            await loadRoles();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete role"
            );
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="rounded-xl bg-white p-6 shadow">
            <h2 className="mb-5 text-2xl font-bold text-gray-800">
                Role Management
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
                        {editingId !== null
                            ? "Update Role"
                            : "Create New Role"}
                    </h3>

                    {/* Required Role Name */}
                    <div>
                        <label
                            htmlFor="role-name"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Role Name <span className="text-red-500">*</span>
                        </label>

                        <input
                            id="role-name"
                            type="text"
                            placeholder="Enter Role Name"
                            value={roleName}
                            onChange={(e) => setRoleName(e.target.value)}
                            maxLength={50}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    {/* Optional Role Description */}
                    <div>
                        <label
                            htmlFor="role-description"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Role Description{" "}
                            <span className="font-normal text-gray-500">
                                (Optional)
                            </span>
                        </label>

                        <textarea
                            id="role-description"
                            placeholder="Enter Role Description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-6 py-3 text-white disabled:opacity-50"
                        >
                            {saving
                                ? "Saving..."
                                : editingId !== null
                                    ? "Update Role"
                                    : "Create Role"}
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
                Available Roles ({roles.length})
            </h3>

            {loading ? (
                <p className="text-gray-500">Loading roles...</p>
            ) : roles.length === 0 ? (
                <p className="text-gray-500">No roles found.</p>
            ) : (
                <div className="space-y-4">
                    {roles.map((role) => (
                        <div
                            key={role.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
                        >
                            <div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <h4 className="font-bold">
                                        {role.name}
                                    </h4>

                                    <span
                                        className={`rounded-full px-3 py-1 text-sm font-semibold ${
                                            role.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-red-100 text-red-700"
                                        }`}
                                    >
                                        {role.is_active ? "Active" : "Inactive"}
                                    </span>

                                    {role.is_system && (
                                        <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-semibold text-purple-700">
                                            System Role
                                        </span>
                                    )}
                                </div>

                                <p className="mt-1 text-gray-600">
                                    {role.description || "No description"}
                                </p>

                                <p className="text-sm text-gray-500">
                                    Role ID: {role.id}
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {canUpdate && !role.is_system && (
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(role)}
                                        className="rounded-lg bg-yellow-500 px-4 py-2 text-white"
                                    >
                                        Edit
                                    </button>
                                )}

                                {canDelete && !role.is_system && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(role)}
                                        disabled={deletingId !== null}
                                        className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-50"
                                    >
                                        {deletingId === role.id
                                            ? "Deleting..."
                                            : "Delete"}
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

export default RoleManagement;
