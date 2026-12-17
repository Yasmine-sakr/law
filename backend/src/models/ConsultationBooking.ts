import mongoose, { Document, Model, Schema } from 'mongoose';

export type ConsultationStatus = 'pending' | 'reviewed' | 'contacted' | 'closed';

export interface IConsultationBooking extends Document {
  fullName: string;
  phone: string;
  email: string;
  consultationType: string;
  preferredDate: string;
  preferredTime: string;
  description: string;
  status: ConsultationStatus;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const consultationBookingSchema = new Schema<IConsultationBooking>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters.'],
      maxlength: [100, 'Full name cannot exceed 100 characters.'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required.'],
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    consultationType: {
      type: String,
      required: [true, 'Consultation type is required.'],
      trim: true,
      maxlength: [100, 'Consultation type cannot exceed 100 characters.'],
    },
    preferredDate: {
      type: String,
      required: [true, 'Preferred date is required.'],
      trim: true,
    },
    preferredTime: {
      type: String,
      required: [true, 'Preferred time is required.'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Request description is required.'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'contacted', 'closed'],
      default: 'pending',
      required: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Admin notes cannot exceed 1000 characters.'],
    },
  },
  {
    timestamps: true,
  },
);

consultationBookingSchema.index({ status: 1, createdAt: -1 });

export const ConsultationBooking: Model<IConsultationBooking> =
  mongoose.models.ConsultationBooking ||
  mongoose.model<IConsultationBooking>('ConsultationBooking', consultationBookingSchema);
