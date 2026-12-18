
import { useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";

import type { Role, RolePayload } from "../../services/roleService";

import { useRoles } from "../../hooks/roles/useRoles";
import { useAddRole } from "../../hooks/roles/useAddRole";
import { useUpdateRole } from "../../hooks/roles/useUpdateRole";
import { useDeleteRole } from "../../hooks/roles/useDeleteRole";
import { useToggleRoleStatus } from "../../hooks/roles/useToggleRoleStatus";

const ROLE_NAME_PATTERN = /^\p{L}[\p{L} ]*\d*$/u;

function validateRoleName(name: string): string | null {
    const trimmedName = name.trim();

    if (!trimmedName) {
        return "Role name is required.";
    }

    if (!ROLE_NAME_PATTERN.test(trimmedName)) {
        return "Role name must start with a letter. Numbers are allowed only at the end.";
    }

    return null;
}

export default function RoleManagement() {
    const { hasPermission } = useAuth();

    // TanStack Query
    const rolesQuery = useRoles();

    // Mutations
    const addRoleMutation = useAddRole();
    const updateRoleMutation = useUpdateRole();
    const deleteRoleMutation = useDeleteRole();
    const toggleRoleMutation = useToggleRoleStatus();

    // Form states
    const [roleName, setRoleName] = useState("");
    const [description, setDescription] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);

    // UI states
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState<"success" | "error">(
        "success"
    );

    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(
        null
    );

    // Permissions
    const canAdd = hasPermission("roles.add");
    const canUpdate = hasPermission("roles.update");
    const canDelete = hasPermission("roles.delete");

    const roles: Role[] = rolesQuery.data ?? [];

    const showMessage = (
        text: string,
        type: "success" | "error" = "success"
    ) => {
        setMessage(text);
        setMessageType(type);
    };

    const resetForm = () => {
        setRoleName("");
        setDescription("");
        setEditingId(null);
    };

    // ADD / UPDATE ROLE
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setMessage("");

        if (editingId !== null && !canUpdate) {
            return;
        }

        if (editingId === null && !canAdd) {
            return;
        }

        const validationError = validateRoleName(roleName);

        if (validationError) {
            showMessage(validationError, "error");
            return;
        }

        const payload: RolePayload = {
            name: roleName.trim(),
            description: description.trim() || null,
        };

        setSaving(true);

        try {
            if (editingId !== null) {
                await updateRoleMutation.mutateAsync({
                    roleId: editingId,
                    payload,
                });

                showMessage("Role updated successfully.");
            } else {
                await addRoleMutation.mutateAsync(payload);

                showMessage("Role created successfully.");
            }

            resetForm();
        } catch (error) {
            showMessage(
                error instanceof Error
                    ? error.message
                    : "Something went wrong.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // EDIT ROLE
    const handleEdit = (role: Role) => {
        if (!canUpdate || role.is_system) {
            return;
        }

        setEditingId(role.id);
        setRoleName(role.name);
        setDescription(role.description ?? "");
        setMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // DELETE ROLE
    const handleDelete = async (role: Role) => {
        if (!canDelete || role.is_system) {
            return;
        }

        const confirmed = window.confirm(
            'Are you sure you want to delete the role "' +
                role.name +
                '"?'
        );

        if (!confirmed) {
            return;
        }

        setDeletingId(role.id);
        setMessage("");

        try {
            await deleteRoleMutation.mutateAsync(role.id);

            showMessage("Role deleted successfully.");

            if (editingId === role.id) {
                resetForm();
            }
        } catch (error) {
            showMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete role.",
                "error"
            );
        } finally {
            setDeletingId(null);
        }
    };

    // ACTIVATE / DEACTIVATE ROLE
    const handleToggleStatus = async (role: Role) => {
        if (!canUpdate || role.is_system) {
            return;
        }

        const newStatus = !role.is_active;

        const confirmed = window.confirm(
            newStatus
                ? 'Are you sure you want to activate "' + role.name + '"?'
                : 'Are you sure you want to deactivate "' + role.name + '"?'
        );

        if (!confirmed) {
            return;
        }

        setStatusUpdatingId(role.id);
        setMessage("");

        try {
            await toggleRoleMutation.mutateAsync({
                roleId: role.id,
                is_active: newStatus,
            });

            showMessage(
                newStatus
                    ? "Role activated successfully."
                    : "Role deactivated successfully."
            );
        } catch (error) {
            showMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to update role status.",
                "error"
            );
        } finally {
            setStatusUpdatingId(null);
        }
    };

    return (
        <div className="space-y-6 p-6">
            {/* PAGE HEADER */}
            <div>
                <h1 className="text-2xl font-bold text-gray-800">
                    Role Management
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    Create, update and manage application roles.
                </p>
            </div>

            {/* MESSAGE */}
            {message && (
                <div
                    className={`rounded-lg border px-4 py-3 text-sm ${
                        messageType === "success"
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {message}
                </div>
            )}

            {/* ADD / UPDATE FORM */}
            {(canAdd || (editingId !== null && canUpdate)) && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-5 text-lg font-semibold text-gray-800">
                        {editingId !== null ? "Update Role" : "Add New Role"}
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label
                                htmlFor="roleName"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Role Name
                            </label>

                            <input
                                id="roleName"
                                type="text"
                                value={roleName}
                                onChange={(event) =>
                                    setRoleName(event.target.value)
                                }
                                placeholder="Enter role name"
                                maxLength={50}
                                required
                                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                            <p className="mt-1 text-xs text-gray-500">
                                Role name must start with a letter. Numbers
                                are allowed only at the end.
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="description"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Description
                            </label>

                            <textarea
                                id="description"
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                placeholder="Enter role description"
                                rows={3}
                                className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving
                                    ? "Please wait..."
                                    : editingId !== null
                                      ? "Update Role"
                                      : "Create Role"}
                            </button>

                            {editingId !== null && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            )}

            {/* ROLES LIST */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                    <h2 className="text-lg font-semibold text-gray-800">
                        Roles List
                    </h2>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                        Total: {roles.length}
                    </span>
                </div>

                {/* LOADING */}
                {rolesQuery.isLoading && (
                    <div className="p-8 text-center text-sm text-gray-500">
                        Loading roles...
                    </div>
                )}

                {/* ERROR */}
                {rolesQuery.isError && (
                    <div className="p-8 text-center">
                        <p className="text-sm text-red-600">
                            {rolesQuery.error instanceof Error
                                ? rolesQuery.error.message
                                : "Failed to load roles."}
                        </p>

                        <button
                            type="button"
                            onClick={() => rolesQuery.refetch()}
                            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* EMPTY STATE */}
                {!rolesQuery.isLoading &&
                    !rolesQuery.isError &&
                    roles.length === 0 && (
                        <div className="p-8 text-center text-sm text-gray-500">
                            No roles found.
                        </div>
                    )}

                {/* TABLE */}
                {!rolesQuery.isLoading &&
                    !rolesQuery.isError &&
                    roles.length > 0 && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                                    <tr>
                                        <th className="px-6 py-4">#</th>
                                        <th className="px-6 py-4">
                                            Role Name
                                        </th>
                                        <th className="px-6 py-4">
                                            Description
                                        </th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Type</th>
                                        <th className="px-6 py-4 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {roles.map((role, index) => (
                                        <tr
                                            key={role.id}
                                            className="transition hover:bg-gray-50"
                                        >
                                            <td className="px-6 py-4 text-gray-500">
                                                {index + 1}
                                            </td>

                                            <td className="px-6 py-4 font-medium text-gray-800">
                                                {role.name}
                                            </td>

                                            <td className="px-6 py-4 text-gray-600">
                                                {role.description || "-"}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                        role.is_active
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {role.is_active
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4">
                                                {role.is_system ? (
                                                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                                                        System Role
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                                                        Custom Role
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-2">
                                                    {canUpdate &&
                                                        !role.is_system && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleEdit(
                                                                        role
                                                                    )
                                                                }
                                                                className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                                                            >
                                                                Edit
                                                            </button>
                                                        )}

                                                    {canUpdate &&
                                                        !role.is_system && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleToggleStatus(
                                                                        role
                                                                    )
                                                                }
                                                                disabled={
                                                                    statusUpdatingId ===
                                                                    role.id
                                                                }
                                                                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                                                                    role.is_active
                                                                        ? "bg-orange-50 text-orange-700 hover:bg-orange-100"
                                                                        : "bg-green-50 text-green-700 hover:bg-green-100"
                                                                }`}
                                                            >
                                                                {statusUpdatingId ===
                                                                role.id
                                                                    ? "Please wait..."
                                                                    : role.is_active
                                                                      ? "Deactivate"
                                                                      : "Activate"}
                                                            </button>
                                                        )}

                                                    {canDelete &&
                                                        !role.is_system && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        role
                                                                    )
                                                                }
                                                                disabled={
                                                                    deletingId ===
                                                                    role.id
                                                                }
                                                                className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                                                            >
                                                                {deletingId ===
                                                                role.id
                                                                    ? "Deleting..."
                                                                    : "Delete"}
                                                            </button>
                                                        )}

                                                    {role.is_system && (
                                                        <span className="text-xs text-gray-400">
                                                            Protected
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
            </div>
        </div>
    );
}
