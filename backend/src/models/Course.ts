import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { bilingualTextSchema, fileMetaSchema, IBilingualText, IFileMeta } from './shared';

export type CoursePricingType = 'free' | 'paid';

export interface ICourse extends Document {
  title: IBilingualText;
  slug: string;
  description: IBilingualText;
  thumbnail?: IFileMeta;
  instructorId?: Types.ObjectId;
  instructorName?: IBilingualText;
  duration?: IBilingualText;
  pricingType: CoursePricingType;
  price?: number;
  currency: string;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title: {
      type: bilingualTextSchema,
      required: [true, 'Course title is required.'],
    },
    slug: {
      type: String,
      required: [true, 'Course slug is required.'],
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'],
    },
    description: {
      type: bilingualTextSchema,
      required: [true, 'Course description is required.'],
    },
    thumbnail: {
      type: fileMetaSchema,
    },
    instructorId: {
      type: Schema.Types.ObjectId,
      ref: 'Lawyer',
    },
    instructorName: {
      type: bilingualTextSchema,
    },
    duration: {
      type: bilingualTextSchema,
    },
    pricingType: {
      type: String,
      enum: ['free', 'paid'],
      required: [true, 'Pricing type is required.'],
    },
    price: {
      type: Number,
      min: [0, 'Price cannot be negative.'],
    },
    currency: {
      type: String,
      default: 'EGP',
      trim: true,
      uppercase: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

courseSchema.index({ slug: 1 }, { unique: true });
courseSchema.index({ isPublished: 1, pricingType: 1 });

export const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>('Course', courseSchema);
