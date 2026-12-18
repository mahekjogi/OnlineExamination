
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { restoreExam } from "../../services/examService";

export function useRestoreExam() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: restoreExam,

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
