import { isAxiosError } from "axios";
import { axiosInstance } from "../axiosInstance";
import { useSession } from "../session";

type ApiErrorResponse = { message?: string };

type RegisterInput = {
    firstName: string;
    lastName: string;
    username: string;
    password: string;
};

export type GroupSummary = {
    id: string;
    name: string;
    description: string | null;
    role: 'admin' | 'member';
};

export type GroupMember = { id: number; name: string; joinedAt: string };
export type ExpenseSplit = { userId: number; amount: number };
export type ExpenseInput = {
    title: string;
    description?: string;
    amount: number;
    paidBy: number;
    splitType: 'equal' | 'exact';
    splits?: ExpenseSplit[];
};
export type GroupExpense = Omit<ExpenseInput, 'splits' | 'description'> & {
    id: string;
    description: string | null;
    createdAt: string;
    viewerShare: number | null;
    createdBy: number;
    splits: ExpenseSplit[];
};
export type Repayment = { id: string; paidBy: number; paidTo: number; amount: number; createdAt: string };
export type GroupDetails = {
    repayments: Repayment[];
    group: GroupSummary;
    members: GroupMember[];
    memberCount: number;
    viewerId: number;
    expenses: GroupExpense[];
};

type CreateGroupInput = { name: string; description?: string };

export function getApiErrorMessage(error: unknown, fallback: string): string {
    const message = isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.message : undefined;
    return typeof message === "string" && message.trim() ? message.trim() : fallback;
}

function authConfig() {
    const { accessToken } = useSession.getState();
    return { headers: accessToken ? { Authorization: "Bearer " + accessToken } : undefined };
}

const query = {
    login: async (username: string, password: string) => {
        const response = await axiosInstance.post<{ token: string }>("/login", {
            username,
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
        const response = await axiosInstance.post<{ group: { id: string; name: string }; inviteCode: string }>("/group", input, {
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });
        return response.data;
    },
    updateGroup: async ({ id, name, description }: { id: string; name: string; description: string | null }) => {
        const { accessToken } = useSession.getState();
        const response = await axiosInstance.patch<{ group: Pick<GroupSummary, 'id' | 'name' | 'description'> }>(
            "/group/" + encodeURIComponent(id),
            { name, description },
            { headers: { Authorization: accessToken ? "Bearer " + accessToken : undefined } },
        );
        return response.data;
    },
    deleteGroup: async (id: string) => {
        const { accessToken } = useSession.getState();
        await axiosInstance.delete("/group/" + encodeURIComponent(id), {
            headers: { Authorization: accessToken ? "Bearer " + accessToken : undefined },
        });
    },
    groupDetails: async (id: string) => {
        const { accessToken } = useSession.getState();
        const response = await axiosInstance.get<GroupDetails>("/group/" + encodeURIComponent(id), {
            headers: accessToken ? { Authorization: "Bearer " + accessToken } : undefined,
        });
        return response.data;
    },
    saveExpense: async (groupId: string, input: ExpenseInput, expenseId?: string) => {
        const path = "/group/" + encodeURIComponent(groupId) + "/expenses";
        const response = await axiosInstance.request<{ expense: Omit<GroupExpense, 'viewerShare' | 'splits'>; splits: ExpenseSplit[] }>({
            ...authConfig(), url: expenseId ? path + "/" + encodeURIComponent(expenseId) : path,
            method: expenseId ? "PATCH" : "POST", data: input,
        });
        return response.data;
    },
    deleteExpense: async (groupId: string, expenseId: string) => {
        await axiosInstance.delete("/group/" + encodeURIComponent(groupId) + "/expenses/" + encodeURIComponent(expenseId), authConfig());
    },
    recordRepayment: async (groupId: string, paidTo: number, amount: number) => {
        const response = await axiosInstance.post<{ repayment: Repayment }>("/group/" + encodeURIComponent(groupId) + "/repayments", { paidTo, amount }, authConfig());
        return response.data.repayment;
    },
    rotateInvite: async (groupId: string) => {
        const response = await axiosInstance.post<{ inviteCode: string }>("/group/" + encodeURIComponent(groupId) + "/invite", undefined, authConfig());
        return response.data.inviteCode;
    },
    joinGroup: async (inviteCode: string) => {
        const { accessToken } = useSession.getState();
        const response = await axiosInstance.post<{ group: { id: string; name: string }; alreadyMember: boolean }>(
            "/group/join",
            { inviteCode },
            { headers: accessToken ? { Authorization: "Bearer " + accessToken } : undefined },
        );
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
