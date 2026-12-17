import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { bilingualTextSchema, fileMetaSchema, IBilingualText, IFileMeta } from './shared';

export interface ILessonAttachment extends IFileMeta {
  _id: Types.ObjectId;
  title?: IBilingualText;
}

export interface ILesson extends Document {
  courseId: Types.ObjectId;
  title: IBilingualText;
  description?: IBilingualText;
  order: number;
  sampleVideo?: IFileMeta;
  attachments: ILessonAttachment[];
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<ILessonAttachment>({
  title: {
    type: bilingualTextSchema,
  },
  storageKey: { type: String, required: true, trim: true },
  originalName: { type: String, required: true, trim: true },
  mimeType: { type: String, required: true, trim: true },
  size: { type: Number, required: true, min: 0 },
});

const lessonSchema = new Schema<ILesson>(
  {
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required.'],
    },
    title: {
      type: bilingualTextSchema,
      required: [true, 'Lesson title is required.'],
    },
    description: {
      type: bilingualTextSchema,
    },
    order: {
      type: Number,
      required: [true, 'Lesson order is required.'],
      min: [1, 'Lesson order must be at least 1.'],
    },
    sampleVideo: {
      type: fileMetaSchema,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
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

lessonSchema.index({ courseId: 1, order: 1 });

export const Lesson: Model<ILesson> =
  mongoose.models.Lesson || mongoose.model<ILesson>('Lesson', lessonSchema);
