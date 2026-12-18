
const API_URL = "http://127.0.0.1:5000/api/roles";

export interface Role {
    id: number;
    name: string;
    description: string | null;
    is_system: boolean;
    is_active: boolean;
    is_deleted: boolean;
    created_at: string;
    updated_at: string;
}

export interface RolePayload {
    name: string;
    description?: string | null;
}

const getHeaders = () => {
    const token = localStorage.getItem("access_token");

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
};

const request = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...getHeaders(),
            ...options.headers,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
};

// GET ALL ROLES
export const getRoles = async (): Promise<Role[]> => {
    const data = await request(`${API_URL}/`);
    return data.roles;
};

// GET SINGLE ROLE
export const getRole = async (roleId: number): Promise<Role> => {
    const data = await request(`${API_URL}/${roleId}`);
    return data.role;
};

// CREATE ROLE
export const addRole = async (payload: RolePayload) => {
    return request(`${API_URL}/`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
};

// UPDATE ROLE
export const updateRole = async ({
    roleId,
    payload,
}: {
    roleId: number;
    payload: Partial<RolePayload>;
}) => {
    return request(`${API_URL}/${roleId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });
};

// DELETE ROLE
export const deleteRole = async (roleId: number) => {
    return request(`${API_URL}/${roleId}`, {
        method: "DELETE",
    });
};

// ACTIVATE / DEACTIVATE ROLE
export const toggleRoleStatus = async ({
    roleId,
    is_active,
}: {
    roleId: number;
    is_active: boolean;
}) => {
    return request(`${API_URL}/${roleId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
    });
};
