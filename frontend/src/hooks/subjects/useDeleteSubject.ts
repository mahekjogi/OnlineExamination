import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteSubject } from "../../services/subjectService";

export function useDeleteSubject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteSubject,
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["subjects"] }),
                queryClient.invalidateQueries({ queryKey: ["deletedSubjects"] }),
            ]);
        },
    });
}