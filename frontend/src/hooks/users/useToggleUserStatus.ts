
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toggleUserStatus } from "../../services/userService";

interface ToggleUserStatusVariables {
    userId: number;
    is_active: boolean;
}

export function useToggleUserStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (variables: ToggleUserStatusVariables) =>
            toggleUserStatus(variables),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
}
