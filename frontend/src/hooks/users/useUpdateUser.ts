
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateUser } from "../../services/userService";
import type { UserPayload } from "../../services/userService";

interface UpdateUserVariables {
    userId: number;
    payload: Partial<UserPayload>;
}

export function useUpdateUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (variables: UpdateUserVariables) =>
            updateUser(variables),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
}
