import { useMutation, useQueryClient } from "@tanstack/react-query";
import { restoreSubject } from "../../services/subjectService";

export function useRestoreSubject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: restoreSubject,
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["subjects"] }),
                queryClient.invalidateQueries({ queryKey: ["deletedSubjects"] }),
            ]);
        },
    });
}