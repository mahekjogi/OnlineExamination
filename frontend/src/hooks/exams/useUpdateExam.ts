
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateExam } from "../../services/examService";

export function useUpdateExam() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateExam,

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
