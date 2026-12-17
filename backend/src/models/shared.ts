import { Schema } from 'mongoose';

export interface IBilingualText {
  ar?: string;
  en?: string;
}

export interface IFileMeta {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}

/**
 * Bilingual text sub-schema requiring at least one non-empty language (ar or en).
 * Allows the other language to be temporarily empty during content creation.
 */
export const bilingualTextSchema = new Schema<IBilingualText>(
  {
    ar: { type: String, trim: true, default: '' },
    en: { type: String, trim: true, default: '' },
  },
  {
    _id: false,
  },
);

bilingualTextSchema.pre('validate', function () {
  const hasAr = typeof this.ar === 'string' && this.ar.trim().length > 0;
  const hasEn = typeof this.en === 'string' && this.en.trim().length > 0;
  if (!hasAr && !hasEn) {
    this.invalidate('ar', 'At least one language (Arabic or English) must be provided.');
  }
});

/**
 * File metadata sub-schema. Stores only storage references and metadata (no binary data).
 */
export const fileMetaSchema = new Schema<IFileMeta>(
  {
    storageKey: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);
