import { create } from "axios"

export const axiosInstance = create({
  baseURL: "https://conti-api.kunalkhandelwal.dev/api/v1",
  timeout: 10_000,
  headers: {
    Accept: "application/json",
  },
})
