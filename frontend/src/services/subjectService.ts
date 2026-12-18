
const API_URL = "http://127.0.0.1:5000/api/subjects";

export interface Subject {
    id: number;
    name: string;
    subject_name?: string;
    description: string;
    is_active: boolean;
    is_deleted: boolean;
}

export interface SubjectPayload {
    subject_name: string;
    description: string;
}

const getHeaders = () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
        throw new Error("Please login first.");
    }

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

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
};

export const getSubjects = async (): Promise<Subject[]> => {
    const data = await request(`${API_URL}/`);

    const subjects = Array.isArray(data.subjects)
        ? data.subjects
        : Array.isArray(data)
            ? data
            : [];

    return subjects.map((subject: Subject) => ({
        ...subject,
        name: subject.name || subject.subject_name || "",
    }));
};

export const getDeletedSubjects = async (): Promise<Subject[]> => {
    const data = await request(`${API_URL}/deleted`);

    const subjects = Array.isArray(data.subjects)
        ? data.subjects
        : [];

    return subjects.map((subject: Subject) => ({
        ...subject,
        name: subject.name || subject.subject_name || "",
    }));
};

export const addSubject = (payload: SubjectPayload) =>
    request(`${API_URL}/`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateSubject = ({
    id,
    payload,
}: {
    id: number;
    payload: SubjectPayload;
}) =>
    request(`${API_URL}/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });

export const deleteSubject = (id: number) =>
    request(`${API_URL}/${id}`, {
        method: "DELETE",
    });

export const updateSubjectStatus = ({
    id,
    is_active,
}: {
    id: number;
    is_active: boolean;
}) =>
    request(`${API_URL}/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
    });

export const restoreSubject = (id: number) =>
    request(`${API_URL}/${id}/restore`, {
        method: "PATCH",
    });
