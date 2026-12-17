import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from './AppError';

/**
 * Parses a JSON string if sent via multipart/form-data, otherwise returns the value as-is.
 */
export function parseJsonIfString(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

export function parseBooleanInput(value: unknown): unknown {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

export const bilingualTextInputSchema = z.preprocess(
  parseJsonIfString,
  z
    .object({
      ar: z.string().trim().optional().default(''),
      en: z.string().trim().optional().default(''),
    })
    .strict()
    .refine((val) => val.ar.length > 0 || val.en.length > 0, {
      message: 'At least one language (Arabic or English) must be provided.',
    }),
);

export function assertValidObjectId(id: string, label = 'record'): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID.`, 400, 'INVALID_ID');
  }
}
