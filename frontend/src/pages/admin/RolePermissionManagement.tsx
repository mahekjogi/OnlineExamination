
import { useEffect, useState } from "react";

interface Role {
    id: number;
    name: string;
    description?: string;
    is_system: boolean;
    is_active: boolean;
    is_deleted: boolean;
}

type PermissionField =
    | "can_view"
    | "can_add"
    | "can_update"
    | "can_delete";

interface PagePermission {
    page_id: number;
    page_name: string;
    page_key: string;
    can_view: boolean;
    can_add: boolean;
    can_update: boolean;
    can_delete: boolean;
}

const API_URL = "http://127.0.0.1:5000";

const permissionFields: PermissionField[] = [
    "can_view",
    "can_add",
    "can_update",
    "can_delete"
];

const permissionLabels: Record<PermissionField, string> = {
    can_view: "View",
    can_add: "Add",
    can_update: "Update",
    can_delete: "Delete"
};

function getToken(): string {
    return localStorage.getItem("access_token") || "";
}

async function apiRequest(
    endpoint: string,
    method: string = "GET",
    body?: unknown
) {
    const token = getToken();

    if (!token) {
        throw new Error("Login required. Access token not found.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: body !== undefined
            ? JSON.stringify(body)
            : undefined
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.msg ||
            data.error ||
            `Request failed (${response.status})`
        );
    }

    return data;
}

function normalizePermissions(
    items: PagePermission[]
): PagePermission[] {
    return items.map((item) => ({
        ...item,
        can_view: item.can_view === true,
        can_add: item.can_add === true,
        can_update: item.can_update === true,
        can_delete: item.can_delete === true
    }));
}

export default function RolePermissionManagement() {
    const [roles, setRoles] = useState<Role[]>([]);
    const [selectedRole, setSelectedRole] = useState<number | "">("");
    const [permissions, setPermissions] = useState<PagePermission[]>([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // LOAD ROLES

    useEffect(() => {
        let cancelled = false;

        const loadRoles = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await apiRequest("/api/roles/");

                if (cancelled) return;

                const roleList: Role[] = Array.isArray(response.roles)
                    ? response.roles
                    : [];

                const activeRoles = roleList.filter(
                    (role) =>
                        !role.is_deleted &&
                        role.is_active !== false
                );

                setRoles(activeRoles);

                const firstRole = activeRoles.find(
                    (role) =>
                        role.name.trim().toLowerCase() === "student"
                ) || activeRoles.find(
                    (role) => !(
                        role.is_system &&
                        role.name.trim().toLowerCase() === "admin"
                    )
                );

                setSelectedRole(firstRole ? firstRole.id : "");
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load roles"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadRoles();

        return () => {
            cancelled = true;
        };
    }, []);

    // --------------------------------------------------
    // LOAD SELECTED ROLE PERMISSIONS
    // --------------------------------------------------

    useEffect(() => {
        if (selectedRole === "") {
            setPermissions([]);
            return;
        }

        let cancelled = false;

        const loadRolePermissions = async () => {
            try {
                setLoading(true);
                setError("");
                setMessage("");
                setPermissions([]);

                const data = await apiRequest(
                    `/api/permissions/role/${selectedRole}`
                );

                if (cancelled) return;

                if (Number(data.role_id) !== selectedRole) {
                    throw new Error(
                        "Selected role does not match response"
                    );
                }

                setPermissions(
                    normalizePermissions(
                        Array.isArray(data.permissions)
                            ? data.permissions
                            : []
                    )
                );
            } catch (err) {
                if (!cancelled) {
                    setPermissions([]);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load role permissions"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadRolePermissions();

        return () => {
            cancelled = true;
        };
    }, [selectedRole]);

    // --------------------------------------------------
    // CHECKBOX CHANGE
    // --------------------------------------------------

    const handlePermissionChange = (
        pageId: number,
        field: PermissionField,
        checked: boolean
    ) => {
        setPermissions((previous) =>
            previous.map((permission) =>
                permission.page_id === pageId
                    ? {
                        ...permission,
                        [field]: checked
                    }
                    : permission
            )
        );

        setMessage("");
        setError("");
    };

    // --------------------------------------------------
    // SAVE ROLE PERMISSIONS
    // --------------------------------------------------

    const saveRolePermissions = async () => {
        if (selectedRole === "") {
            setError("Please select a role");
            return;
        }

        const role = roles.find(
            (item) => item.id === selectedRole
        );

        if (
            role?.is_system &&
            role.name.trim().toLowerCase() === "admin"
        ) {
            setError(
                "System Admin role permissions cannot be modified"
            );
            return;
        }

        try {
            setSaving(true);
            setError("");
            setMessage("");

            await apiRequest(
                `/api/permissions/role/${selectedRole}`,
                "PUT",
                {
                    permissions: permissions.map((permission) => ({
                        page_id: permission.page_id,
                        can_view: permission.can_view,
                        can_add: permission.can_add,
                        can_update: permission.can_update,
                        can_delete: permission.can_delete
                    }))
                }
            );

            const data = await apiRequest(
                `/api/permissions/role/${selectedRole}`
            );

            setPermissions(
                normalizePermissions(
                    Array.isArray(data.permissions)
                        ? data.permissions
                        : []
                )
            );

            setMessage("Role permissions saved successfully.");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save role permissions"
            );
        } finally {
            setSaving(false);
        }
    };

    // --------------------------------------------------
    // SELECTED ROLE
    // --------------------------------------------------

    const currentRole = roles.find(
        (role) => role.id === selectedRole
    );

    const isSystemAdminRole = Boolean(
        currentRole?.is_system &&
        currentRole.name.trim().toLowerCase() === "admin"
    );

    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <div className="p-4 md:p-6">

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800">
                    Role Permission Management
                </h1>

                <p className="text-sm text-gray-500 mt-1">
                    Manage permissions for each role using checkboxes.
                </p>
            </div>

            {/* ROLE SELECTION */}

            <div className="mb-6">
                <label className="block font-semibold text-gray-700 mb-2">
                    Select Role
                </label>

                <select
                    value={selectedRole}
                    disabled={loading || saving}
                    onChange={(event) => {
                        setPermissions([]);
                        setSelectedRole(
                            event.target.value
                                ? Number(event.target.value)
                                : ""
                        );
                    }}
                    className="border border-gray-300 rounded-lg px-3 py-2 w-full max-w-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="">
                        Select Role
                    </option>

                    {roles
                        .filter(
                            (role) => !(
                                role.is_system &&
                                role.name.trim().toLowerCase() === "admin"
                            )
                        )
                        .map((role) => (
                            <option
                                key={role.id}
                                value={role.id}
                            >
                                {role.name}
                            </option>
                        ))}
                </select>

                {currentRole && (
                    <p className="text-sm text-gray-500 mt-2">
                        Selected Role: {currentRole.name}
                    </p>
                )}
            </div>

            {/* MESSAGES */}

            {error && (
                <div className="bg-red-100 border border-red-300 text-red-700 p-3 rounded-lg mb-4">
                    {error}
                </div>
            )}

            {message && (
                <div className="bg-green-100 border border-green-300 text-green-700 p-3 rounded-lg mb-4">
                    {message}
                </div>
            )}

            {/* LOADING */}

            {loading && (
                <div className="py-6 text-gray-600">
                    Loading permissions...
                </div>
            )}

            {/* PERMISSION TABLE */}

            {!loading && permissions.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">

                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border-b border-gray-300 p-4 text-left">
                                        Page
                                    </th>

                                    {permissionFields.map((field) => (
                                        <th
                                            key={field}
                                            className="border-b border-gray-300 p-4 text-center"
                                        >
                                            {permissionLabels[field]}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {permissions.map((permission) => (
                                    <tr
                                        key={permission.page_id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className="border-b border-gray-200 p-4 font-medium text-gray-800">
                                            {permission.page_name}
                                        </td>

                                        {permissionFields.map((field) => (
                                            <td
                                                key={field}
                                                className="border-b border-gray-200 p-4 text-center"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        permission[field] === true
                                                    }
                                                    disabled={
                                                        saving ||
                                                        isSystemAdminRole
                                                    }
                                                    onChange={(event) => {
                                                        handlePermissionChange(
                                                            permission.page_id,
                                                            field,
                                                            event.target.checked
                                                        );
                                                    }}
                                                    className="h-5 w-5 cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>

                        </table>
                    </div>

                    {/* SAVE BUTTON */}

                    <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-gray-500">
                            Checked = Allow | Unchecked = Deny
                        </p>

                        <button
                            type="button"
                            onClick={saveRolePermissions}
                            disabled={
                                saving ||
                                loading ||
                                permissions.length === 0 ||
                                isSystemAdminRole
                            }
                            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving ? "Saving..." : "Save Permissions"}
                        </button>
                    </div>
                </div>
            )}

            {/* EMPTY STATE */}

            {!loading && permissions.length === 0 && !error && (
                <div className="border border-gray-200 rounded-lg p-8 text-center text-gray-500">
                    {selectedRole === ""
                        ? "Please select a role."
                        : "No permissions found."}
                </div>
            )}

        </div>
    );
}
