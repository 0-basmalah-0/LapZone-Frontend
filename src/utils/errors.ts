import { ApiError } from '@/services/http';
import { fieldErrorMap } from '@/utils/parse';

export function explain(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function formErrors(error: unknown): Record<string, string> {
  return error instanceof ApiError ? fieldErrorMap(error.body) : {};
}

export function safeNext(value: string | null, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\') || value.includes('://')) return fallback;
  return value;
}
