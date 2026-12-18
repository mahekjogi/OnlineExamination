import { useQuery } from "@tanstack/react-query";
import {
    getSubjects,
    getDeletedSubjects,
} from "../../services/subjectService";

export function useSubjects(enabled: boolean) {
    const subjectsQuery = useQuery({
        queryKey: ["subjects"],
        queryFn: getSubjects,
        enabled,
    });

    const deletedSubjectsQuery = useQuery({
        queryKey: ["deletedSubjects"],
        queryFn: getDeletedSubjects,
        enabled,
    });

    return {
        subjects: subjectsQuery.data ?? [],
        deletedSubjects: deletedSubjectsQuery.data ?? [],
        loading: subjectsQuery.isLoading || deletedSubjectsQuery.isLoading,
        error: subjectsQuery.error || deletedSubjectsQuery.error,
        refetch: subjectsQuery.refetch,
    };
}