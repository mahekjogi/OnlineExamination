
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteRole } from "../../services/roleService";

export function useDeleteRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteRole,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["roles"],
            });
        },
    });
}
