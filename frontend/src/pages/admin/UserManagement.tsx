
import { useEffect, useState } from "react";

interface User {
    id: number;
    fullname: string;
    email: string;
    role_id: number;
    role: string | null;
    is_active: boolean;
    is_deleted: boolean;
    email_verified: boolean;
}

interface Role {
    id: number;
    name: string;
    description: string | null;
    is_system: boolean;
    is_active: boolean;
    is_deleted: boolean;
}

const API_URL = "http://127.0.0.1:5000/api";

function getHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("access_token") || ""}`,
    };
}

export default function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    const [editingUserId, setEditingUserId] = useState<number | null>(null);

    const [fullname, setFullname] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [roleId, setRoleId] = useState("");

    useEffect(() => {
        loadInitialData();
    }, []);

    async function loadInitialData() {
        setLoading(true);
        setMessage("");

        try {
            const [usersResponse, rolesResponse] = await Promise.all([
                fetch(`${API_URL}/users/`, {
                    headers: getHeaders(),
                }),
                fetch(`${API_URL}/roles/`, {
                    headers: getHeaders(),
                }),
            ]);

            const usersData = await usersResponse.json();
            const rolesData = await rolesResponse.json();

            if (!usersResponse.ok) {
                throw new Error(
                    usersData.message || "Unable to load users."
                );
            }

            if (!rolesResponse.ok) {
                throw new Error(
                    rolesData.message || "Unable to load roles."
                );
            }

            setUsers(usersData.users || []);

            const roleList: Role[] = Array.isArray(rolesData)
                ? rolesData
                : rolesData.roles || [];

            setRoles(
                roleList.filter(
                    (role) => role.is_active && !role.is_deleted
                )
            );
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Data loading error."
            );
        } finally {
            setLoading(false);
        }
    }

    function resetForm() {
        setEditingUserId(null);
        setFullname("");
        setEmail("");
        setPassword("");
        setRoleId("");
    }

    function startEdit(user: User) {
        setEditingUserId(user.id);
        setFullname(user.fullname);
        setEmail(user.email);
        setPassword("");
        setRoleId(String(user.role_id));
        setMessage("");
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!fullname.trim() || !email.trim() || !roleId) {
            setMessage("Please fill in all required fields.");
            return;
        }

        if (!editingUserId && password.length < 8) {
            setMessage("Password must be at least 8 characters long.");
            return;
        }

        setSaving(true);
        setMessage("");

        try {
            const payload: Record<string, unknown> = {
                fullname: fullname.trim(),
                email: email.trim(),
                role_id: Number(roleId),
            };

            if (password) {
                payload.password = password;
            }

            const url = editingUserId
                ? `${API_URL}/users/${editingUserId}`
                : `${API_URL}/users/`;

            const response = await fetch(url, {
                method: editingUserId ? "PUT" : "POST",
                headers: getHeaders(),
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save user.");
            }

            setMessage(
                editingUserId
                    ? "User updated successfully."
                    : "User created successfully."
            );

            resetForm();
            await loadInitialData();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "User save error."
            );
        } finally {
            setSaving(false);
        }
    }

    async function toggleStatus(user: User) {
        const newStatus = !user.is_active;

        if (
            !window.confirm(
                `Are you sure you want to change ${user.fullname} status to ${newStatus ? "Active" : "Inactive"}?`
            )
        ) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/users/${user.id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders(),
                    body: JSON.stringify({ is_active: newStatus }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update status.");
            }

            setMessage("User status updated successfully.");
            await loadInitialData();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Status update error."
            );
        }
    }

    async function deleteUser(user: User) {
        if (
            !window.confirm(
                `Are you sure you want to delete ${user.fullname}?`
            )
        ) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/users/${user.id}`,
                {
                    method: "DELETE",
                    headers: getHeaders(),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete user.");
            }

            setMessage("User deleted successfully.");
            await loadInitialData();
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Delete error."
            );
        }
    }

    if (loading) {
        return <div className="p-6">Loading Users...</div>;
    }

    return (
        <div className="p-6">
            <h1 className="mb-6 text-2xl font-bold">
                User Management
            </h1>

            {message && (
                <div className="mb-4 rounded bg-blue-50 p-3 text-blue-700">
                    {message}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="mb-8 rounded-lg bg-white p-5 shadow"
            >
                <h2 className="mb-4 text-lg font-semibold">
                    {editingUserId ? "Update User" : "Add New User"}
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                    {/* Full Name - Required */}
                    <div>
                        <label
                            htmlFor="user-fullname"
                            className="mb-1 block font-medium"
                        >
                            Full Name <span className="text-red-500">*</span>
                        </label>

                        <input
                            id="user-fullname"
                            type="text"
                            value={fullname}
                            onChange={(e) => setFullname(e.target.value)}
                            maxLength={100}
                            required
                            className="w-full rounded border p-2"
                        />
                    </div>

                    {/* Email - Required */}
                    <div>
                        <label
                            htmlFor="user-email"
                            className="mb-1 block font-medium"
                        >
                            Email <span className="text-red-500">*</span>
                        </label>

                        <input
                            id="user-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            maxLength={120}
                            required
                            className="w-full rounded border p-2"
                        />
                    </div>

                    {/* Password - Required on Add, Optional on Update */}
                    <div>
                        <label
                            htmlFor="user-password"
                            className="mb-1 block font-medium"
                        >
                            Password{" "}
                            {editingUserId ? (
                                <span className="font-normal text-gray-500">
                                    (Optional)
                                </span>
                            ) : (
                                <span className="text-red-500">*</span>
                            )}
                        </label>

                        <input
                            id="user-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            minLength={editingUserId ? undefined : 8}
                            maxLength={72}
                            required={!editingUserId}
                            className="w-full rounded border p-2"
                        />
                    </div>

                    {/* Assign Role - Required */}
                    <div>
                        <label
                            htmlFor="user-role"
                            className="mb-1 block font-medium"
                        >
                            Assign Role <span className="text-red-500">*</span>
                        </label>

                        <select
                            id="user-role"
                            value={roleId}
                            onChange={(e) => setRoleId(e.target.value)}
                            required
                            className="w-full rounded border p-2"
                        >
                            <option value="">Select Role</option>

                            {roles.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-5 flex gap-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
                    >
                        {saving
                            ? "Saving..."
                            : editingUserId
                                ? "Update User"
                                : "Create User"}
                    </button>

                    {editingUserId !== null && (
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

            <div className="overflow-x-auto rounded-lg bg-white shadow">
                <table className="w-full text-left">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-3">ID</th>
                            <th className="p-3">Full Name</th>
                            <th className="p-3">Email</th>
                            <th className="p-3">Role</th>
                            <th className="p-3">Status</th>
                            <th className="p-3">Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {users.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="p-5 text-center">
                                    No Users Found
                                </td>
                            </tr>
                        ) : (
                            users.map((user) => (
                                <tr key={user.id} className="border-t">
                                    <td className="p-3">{user.id}</td>
                                    <td className="p-3">{user.fullname}</td>
                                    <td className="p-3">{user.email}</td>
                                    <td className="p-3">{user.role}</td>

                                    <td className="p-3">
                                        <span
                                            className={
                                                user.is_active
                                                    ? "text-green-600"
                                                    : "text-red-600"
                                            }
                                        >
                                            {user.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>

                                    <td className="p-3">
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(user)}
                                                className="rounded bg-blue-600 px-3 py-1 text-white"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => toggleStatus(user)}
                                                className="rounded bg-amber-500 px-3 py-1 text-white"
                                            >
                                                {user.is_active ? "Deactivate" : "Activate"}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => deleteUser(user)}
                                                className="rounded bg-red-600 px-3 py-1 text-white"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
