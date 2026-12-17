
const API_BASE_URL = "http://127.0.0.1:5000/api";

export const apiRequest = async (
    endpoint: string,
    options: RequestInit = {}
) => {
    const token = localStorage.getItem("access_token");

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || data.msg || "API request failed");
    }

    return data;
};
