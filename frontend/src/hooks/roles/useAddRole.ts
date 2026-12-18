
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addRole } from "../../services/roleService";

export function useAddRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: addRole,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["roles"],
            });
        },
    });
}
