import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addSubject } from "../../services/subjectService";

export function useAddSubject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: addSubject,
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["subjects"],
            });
        },
    });
}