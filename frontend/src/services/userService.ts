
const API_URL = "http://127.0.0.1:5000/api/users";

export interface User {
    id: number;
    fullname: string;
    email: string;
    role_id: number;
    role: string | null;
    is_active: boolean;
    is_deleted: boolean;
    email_verified: boolean;
}

export interface UserPayload {
    fullname: string;
    email: string;
    role_id: number;
    password?: string;
}

interface UserResponse {
    success: boolean;
    message?: string;
    users?: User[];
    user?: User;
}

const getHeaders = () => {
    const token = localStorage.getItem("access_token");

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token || ""}`,
    };
};

const request = async (
    url: string,
    options: RequestInit = {}
): Promise<UserResponse> => {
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

// GET ALL USERS
export const getUsers = async (): Promise<User[]> => {
    const data = await request(`${API_URL}/`);
    return data.users || [];
};

// ADD USER
export const addUser = async (payload: UserPayload) => {
    return request(`${API_URL}/`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
};

// UPDATE USER
export const updateUser = async ({
    userId,
    payload,
}: {
    userId: number;
    payload: Partial<UserPayload>;
}) => {
    return request(`${API_URL}/${userId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });
};

// DELETE USER
export const deleteUser = async (userId: number) => {
    return request(`${API_URL}/${userId}`, {
        method: "DELETE",
    });
};

// ACTIVATE / DEACTIVATE USER
export const toggleUserStatus = async ({
    userId,
    is_active,
}: {
    userId: number;
    is_active: boolean;
}) => {
    return request(`${API_URL}/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
    });
};
