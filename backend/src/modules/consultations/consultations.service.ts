import {
  ConsultationBooking,
  type ConsultationStatus,
  type IConsultationBooking,
} from '../../models/ConsultationBooking';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type {
  CreatePublicConsultationInput,
  ListConsultationsQuery,
  UpdateConsultationInput,
} from './consultations.validation';

const VALID_STATUS_TRANSITIONS: Record<ConsultationStatus, readonly ConsultationStatus[]> = {
  pending: ['reviewed', 'contacted', 'closed'],
  reviewed: ['contacted', 'closed', 'pending'],
  contacted: ['closed', 'reviewed'],
  closed: ['reviewed', 'contacted'],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function submitPublicConsultation(
  input: CreatePublicConsultationInput,
): Promise<IConsultationBooking> {
  return ConsultationBooking.create({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    consultationType: input.consultationType,
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    description: input.description,
    status: 'pending',
  });
}

export async function listAdminConsultations(query: ListConsultationsQuery): Promise<{
  consultations: IConsultationBooking[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}> {
  const filter: Record<string, unknown> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search && query.search.length > 0) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { fullName: pattern },
      { email: pattern },
      { phone: pattern },
      { consultationType: pattern },
      { description: pattern },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [consultations, total] = await Promise.all([
    ConsultationBooking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    ConsultationBooking.countDocuments(filter),
  ]);

  return {
    consultations,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getAdminConsultationById(id: string): Promise<IConsultationBooking> {
  assertValidObjectId(id, 'consultation');

  const booking = await ConsultationBooking.findById(id);
  if (!booking) {
    throw new AppError('Consultation booking not found.', 404, 'NOT_FOUND');
  }

  return booking;
}

export async function updateAdminConsultation(
  id: string,
  input: UpdateConsultationInput,
): Promise<IConsultationBooking> {
  const booking = await getAdminConsultationById(id);

  if (input.status !== undefined && input.status !== booking.status) {
    const allowedNext = VALID_STATUS_TRANSITIONS[booking.status];
    if (!allowedNext.includes(input.status)) {
      throw new AppError(
        `Invalid status transition from "${booking.status}" to "${input.status}".`,
        400,
        'INVALID_STATUS_TRANSITION',
      );
    }
    booking.status = input.status;
  }

  if (input.adminNotes !== undefined) {
    booking.adminNotes = input.adminNotes;
  }

  await booking.save();
  return booking;
}
