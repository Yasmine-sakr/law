import mongoose, { Document, Model, Schema } from 'mongoose';
import { bilingualTextSchema, fileMetaSchema, IBilingualText, IFileMeta } from './shared';

export interface ILawyer extends Document {
  name: IBilingualText;
  professionalTitle: IBilingualText;
  bio: IBilingualText;
  specialization: IBilingualText;
  experienceYears?: number;
  qualifications: {
    ar: string[];
    en: string[];
  };
  profileImage?: IFileMeta;
  isFeatured: boolean;
  displayOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const lawyerSchema = new Schema<ILawyer>(
  {
    name: {
      type: bilingualTextSchema,
      required: [true, 'Lawyer name is required.'],
    },
    professionalTitle: {
      type: bilingualTextSchema,
      required: [true, 'Professional title is required.'],
    },
    bio: {
      type: bilingualTextSchema,
      required: [true, 'Biography is required.'],
    },
    specialization: {
      type: bilingualTextSchema,
      required: [true, 'Specialization is required.'],
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience years cannot be negative.'],
    },
    qualifications: {
      ar: { type: [String], default: [] },
      en: { type: [String], default: [] },
    },
    profileImage: {
      type: fileMetaSchema,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

lawyerSchema.index({ isPublished: 1, displayOrder: 1 });

export const Lawyer: Model<ILawyer> =
  mongoose.models.Lawyer || mongoose.model<ILawyer>('Lawyer', lawyerSchema);
