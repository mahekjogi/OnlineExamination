
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteExam } from "../../services/examService";

export function useDeleteExam() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteExam,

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
