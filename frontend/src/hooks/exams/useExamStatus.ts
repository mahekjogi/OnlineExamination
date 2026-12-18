
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateExamStatus } from "../../services/examService";

export function useExamStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateExamStatus,

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["exams"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["deletedExams"],
                }),
            ]);
        },
    });
}
