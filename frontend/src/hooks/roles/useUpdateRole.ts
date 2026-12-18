
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateRole } from "../../services/roleService";

export function useUpdateRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateRole,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["roles"],
            });
        },
    });
}
