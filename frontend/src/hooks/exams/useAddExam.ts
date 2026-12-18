
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addExam } from "../../services/examService";

export function useAddExam() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: addExam,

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
