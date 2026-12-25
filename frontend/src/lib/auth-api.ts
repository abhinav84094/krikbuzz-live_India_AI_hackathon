
import { api } from "./api";
import { setAuthToken, removeAuthToken } from "./auth-token";

import type {
  LoginRequest,
  AuthResponse,
  User,
} from "@/types/auth";

export async function loginUser(
  credentials: LoginRequest
): Promise<User> {
  const response = await api.post<AuthResponse>(
    "/api/auth/login",
    credentials
  );

  const { token, user } = response.data;
 setAuthToken(token);
    localStorage.setItem("krikbuzz_user", JSON.stringify(user));

  return user;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export async function signupUser(
  credentials: SignupRequest
): Promise<User> {
  const response = await api.post<AuthResponse>(
    "/api/auth/signup",
    credentials
  );

  const { token, user } = response.data;
  setAuthToken(token);
  localStorage.setItem("krikbuzz_user", JSON.stringify(user));

  return user;
}

export function logoutUser(): void {
  removeAuthToken();
  localStorage.removeItem("krikbuzz_user");
}
