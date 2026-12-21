import { isAxiosError } from 'axios';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

export function extractFieldErrors(err: unknown): { message: string | null; errors: Record<string, string> } {
    if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(err)) {
        const data = err.response?.data;

        if (data?.errors) {
            const errors = Object.fromEntries(Object.entries(data.errors).map(([key, messages]) => [key, messages[0]]));
            return { message: null, errors };
        }

        return { message: data?.message ?? FALLBACK_MESSAGE, errors: {} };
    }

    return { message: FALLBACK_MESSAGE, errors: {} };
}
