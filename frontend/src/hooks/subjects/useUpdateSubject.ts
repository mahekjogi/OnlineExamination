import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateSubject } from "../../services/subjectService";

export function useUpdateSubject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateSubject,
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["subjects"],
            });
        },
    });
}