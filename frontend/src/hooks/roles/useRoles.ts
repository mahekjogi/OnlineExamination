
import { useQuery } from "@tanstack/react-query";
import { getRoles } from "../../services/roleService";

export function useRoles(enabled: boolean = true) {
    return useQuery({
        queryKey: ["roles"],
        queryFn: getRoles,
        enabled,
    });
}
