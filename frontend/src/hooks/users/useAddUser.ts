
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addUser } from "../../services/userService";
import type { UserPayload } from "../../services/userService";

export function useAddUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UserPayload) => addUser(payload),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
}
