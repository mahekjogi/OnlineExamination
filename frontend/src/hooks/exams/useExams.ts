
import { useQuery } from "@tanstack/react-query";
import {
    getExams,
    getDeletedExams,
    getSubjects,
} from "../../services/examService";

export function useExams(
    enabled: boolean,
    deletedEnabled: boolean = enabled
) {
    const examsQuery = useQuery({
        queryKey: ["exams"],
        queryFn: getExams,
        enabled,
    });

    const deletedExamsQuery = useQuery({
        queryKey: ["deletedExams"],
        queryFn: getDeletedExams,
        enabled: deletedEnabled,
    });

    const subjectsQuery = useQuery({
        queryKey: ["subjects"],
        queryFn: getSubjects,
        enabled,
    });

    return {
        exams: examsQuery.data ?? [],
        deletedExams: deletedExamsQuery.data ?? [],
        subjects: subjectsQuery.data ?? [],

        loading:
            examsQuery.isLoading ||
            deletedExamsQuery.isLoading ||
            subjectsQuery.isLoading,

        error:
            examsQuery.error ||
            deletedExamsQuery.error ||
            subjectsQuery.error,
    };
}
