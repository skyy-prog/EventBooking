import axios from 'axios';

export const TOKEN_KEY = 'token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  timeout: 15_000,
});

// Attach the login token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Tell the app when the token has expired, so it can sign the user out.
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.data?.error?.code === 'UNAUTHENTICATED') {
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});

interface ApiError {
  message: string;
  details?: { field: string; message: string }[];
}

// Turns any failure into a sentence we can show to the user.
export function errorMessage(error: unknown) {
  if (axios.isAxiosError<{ error: ApiError }>(error)) {
    const apiError = error.response?.data?.error;
    if (apiError?.details?.length) {
      return apiError.details.map((d) => d.message).join('. ');
    }
    if (apiError) return apiError.message;
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return 'Something went wrong. Please try again.';
}
