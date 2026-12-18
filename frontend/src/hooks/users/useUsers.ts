
import { useQuery } from "@tanstack/react-query";
import { getUsers } from "../../services/userService";

export function useUsers(enabled: boolean = true) {
    return useQuery({
        queryKey: ["users"],
        queryFn: getUsers,
        enabled,
    });
}
