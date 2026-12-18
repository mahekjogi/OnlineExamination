import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateSubjectStatus } from "../../services/subjectService";

export function useSubjectStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateSubjectStatus,
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["subjects"],
            });
        },
    });
}