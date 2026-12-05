import { isAxiosError } from "axios";
import { axiosInstance } from "../axiosInstance";
import { useSession } from "../session";

type ApiErrorResponse = { message?: string };

type RegisterInput = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
};

export type GroupSummary = {
    id: string;
    name: string;
    description: string | null;
    role: 'admin' | 'member';
};

type CreateGroupInput = { name: string; description?: string };

export function getApiErrorMessage(error: unknown, fallback: string): string {
    const message = isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.message : undefined;
    return typeof message === "string" && message.trim() ? message.trim() : fallback;
}

const query = {
    login: async (email: string, password: string) => {
        const response = await axiosInstance.post<{ token: string }>("/login", {
            email,
            password,
        });

        return response.data;
    },
    register: async (input: RegisterInput) => {
        const response = await axiosInstance.post("/register", input);
        return response.data;
    },

    createGroup: async (input: CreateGroupInput) => {
        const { accessToken } = useSession.getState();
        const response = await axiosInstance.post<{ group: { id: string } }>("/group", input, {
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });
        return response.data;
    },
    allGroups: async () => {
        const { accessToken } = useSession.getState()
        const response = await axiosInstance.get<{ success: boolean; Allgroups: GroupSummary[] }>("/group", {
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });
        return response.data;
    }
};

export default query;
