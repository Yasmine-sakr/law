'use client';

import { useState, type FormEvent } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import { ApiClientError } from '@/lib/api';
import { submitConsultationBooking } from '@/lib/public-api';
import type { ConsultationBookingPayload, ConsultationBookingRecord } from '@/types/public';

interface ConsultationBookingViewProps {
  dict: Dictionary;
}

type FieldErrors = Partial<Record<keyof ConsultationBookingPayload, string>>;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ConsultationBookingView({ dict }: ConsultationBookingViewProps) {
  const [form, setForm] = useState<ConsultationBookingPayload>({
    fullName: '',
    phone: '',
    email: '',
    consultationType: dict.consultation.consultationTypes[0] ?? '',
    preferredDate: '',
    preferredTime: '',
    description: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<ConsultationBookingRecord | null>(null);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (form.fullName.trim().length < 2 || form.fullName.trim().length > 100) {
      errors.fullName = dict.consultation.validation.fullName;
    }
    if (form.phone.trim().length < 6 || form.phone.trim().length > 30) {
      errors.phone = dict.consultation.validation.phone;
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errors.email = dict.consultation.validation.email;
    }
    if (form.consultationType.trim().length < 2) {
      errors.consultationType = dict.consultation.validation.consultationType;
    }
    if (!ISO_DATE_REGEX.test(form.preferredDate.trim())) {
      errors.preferredDate = dict.consultation.validation.preferredDate;
    }
    if (!TIME_24H_REGEX.test(form.preferredTime.trim())) {
      errors.preferredTime = dict.consultation.validation.preferredTime;
    }
    if (form.description.trim().length < 5 || form.description.trim().length > 2000) {
      errors.description = dict.consultation.validation.description;
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validate();
    setFieldErrors(errors);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const record = await submitConsultationBooking({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        consultationType: form.consultationType.trim(),
        preferredDate: form.preferredDate.trim(),
        preferredTime: form.preferredTime.trim(),
        description: form.description.trim(),
      });
      setSubmittedRecord(record);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError(dict.common.errorFallback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRecord(null);
    setServerError(null);
    setFieldErrors({});
    setForm({
      fullName: '',
      phone: '',
      email: '',
      consultationType: dict.consultation.consultationTypes[0] ?? '',
      preferredDate: '',
      preferredTime: '',
      description: '',
    });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{dict.consultation.title}</h1>
        <p className="mt-2 text-base leading-relaxed text-slate-600">
          {dict.consultation.subtitle}
        </p>
      </header>

      {submittedRecord ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-emerald-900">{dict.consultation.successTitle}</h2>
          <p className="mt-2 text-sm text-emerald-800">{dict.consultation.successMessage}</p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            {dict.consultation.submitAnother}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          {serverError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {serverError}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.fullName}
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder={dict.consultation.fullNamePlaceholder}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.phone}
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder={dict.consultation.phonePlaceholder}
                dir="ltr"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.email}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={dict.consultation.emailPlaceholder}
                dir="ltr"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.consultationType}
              </label>
              <select
                value={form.consultationType}
                onChange={(e) => setForm({ ...form, consultationType: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {dict.consultation.consultationTypes.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
              {fieldErrors.consultationType && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.consultationType}</p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.preferredDate}
              </label>
              <input
                type="date"
                value={form.preferredDate}
                onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.preferredDate && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.preferredDate}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.consultation.preferredTime}
              </label>
              <input
                type="time"
                value={form.preferredTime}
                onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.preferredTime && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.preferredTime}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {dict.consultation.description}
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={dict.consultation.descriptionPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? dict.consultation.submitting : dict.consultation.submit}
          </button>
        </form>
      )}
    </div>
  );
}
