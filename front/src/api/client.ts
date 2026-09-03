import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:3000/api/v1/auth",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});
