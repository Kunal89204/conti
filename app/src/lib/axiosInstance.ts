import { create } from "axios"

export const axiosInstance = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.86:8001/api/v1",
  timeout: 10_000,
  headers: {
    Accept: "application/json",
  },
})
