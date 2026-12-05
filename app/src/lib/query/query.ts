import { isAxiosError } from "axios";
import { axiosInstance } from "../axiosInstance";

type ApiErrorResponse = { message?: string };

type RegisterInput = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
};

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
};

export default query;
