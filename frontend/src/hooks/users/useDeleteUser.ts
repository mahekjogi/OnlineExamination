
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteUser } from "../../services/userService";

export function useDeleteUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: number) => deleteUser(userId),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
}
