
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toggleRoleStatus } from "../../services/roleService";

export function useToggleRoleStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: toggleRoleStatus,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["roles"],
            });
        },
    });
}
