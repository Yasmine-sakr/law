import mongoose, { Document, Model, Schema } from 'mongoose';
import { bilingualTextSchema, fileMetaSchema, IBilingualText, IFileMeta } from './shared';

export interface IService extends Document {
  title: IBilingualText;
  description: IBilingualText;
  image?: IFileMeta;
  isFeatured: boolean;
  displayOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    title: {
      type: bilingualTextSchema,
      required: [true, 'Service title is required.'],
    },
    description: {
      type: bilingualTextSchema,
      required: [true, 'Service description is required.'],
    },
    image: {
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

serviceSchema.index({ isPublished: 1, displayOrder: 1 });

export const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>('Service', serviceSchema);
