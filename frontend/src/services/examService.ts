
const API_URL = "http://127.0.0.1:5000/api";

export interface Exam {
    id: number;
    exam_name: string;
    subject_id: number;
    total_questions: number;
    total_marks: number;
    passing_marks: number;
    duration_minutes: number;
    is_active: boolean;
}

export interface Subject {
    id: number;
    subject_name: string;
}

export interface ExamPayload {
    exam_name: string;
    subject_id: number;
    total_questions: number;
    total_marks: number;
    passing_marks: number;
    duration_minutes: number;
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

const extractExams = (data: any): Exam[] => {
    return Array.isArray(data.exams)
        ? data.exams
        : Array.isArray(data)
            ? data
            : [];
};

export const getExams = async (): Promise<Exam[]> => {
    const data = await request(`${API_URL}/exams/`);
    return extractExams(data);
};

export const getDeletedExams = async (): Promise<Exam[]> => {
    const data = await request(`${API_URL}/exams/deleted`);
    return extractExams(data);
};

export const getSubjects = async (): Promise<Subject[]> => {
    const data = await request(`${API_URL}/subjects/`);

    return Array.isArray(data.subjects)
        ? data.subjects
        : Array.isArray(data)
            ? data
            : [];
};

export const addExam = (payload: ExamPayload) =>
    request(`${API_URL}/exams/`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateExam = ({
    id,
    payload,
}: {
    id: number;
    payload: ExamPayload;
}) =>
    request(`${API_URL}/exams/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });

export const deleteExam = (id: number) =>
    request(`${API_URL}/exams/${id}`, {
        method: "DELETE",
    });

export const updateExamStatus = ({
    id,
    is_active,
}: {
    id: number;
    is_active: boolean;
}) =>
    request(`${API_URL}/exams/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
    });

export const restoreExam = (id: number) =>
    request(`${API_URL}/exams/${id}/restore`, {
        method: "PATCH",
    });
