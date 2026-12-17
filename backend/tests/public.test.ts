import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { Course } from '../src/models/Course';
import { Lawyer } from '../src/models/Lawyer';
import { Lesson } from '../src/models/Lesson';
import { Service } from '../src/models/Service';
import {
  courseSlugParamSchema,
  listPublicCoursesQuerySchema,
  listPublicQuerySchema,
} from '../src/modules/public/public.validation';

async function withTestServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

test('Public query & slug Zod schemas validate pagination, filters, and reject unknown params', () => {
  assert.equal(listPublicQuerySchema.safeParse({ featured: 'true', page: '1', limit: '10' }).success, true);
  assert.equal(listPublicQuerySchema.safeParse({ unknown: 'x' }).success, false);

  assert.equal(
    listPublicCoursesQuerySchema.safeParse({ pricingType: 'free', search: 'contract', page: '2' }).success,
    true,
  );
  assert.equal(listPublicCoursesQuerySchema.safeParse({ pricingType: 'vip' }).success, false);

  assert.equal(courseSlugParamSchema.safeParse('Commercial-Law').success, true);
  assert.equal(courseSlugParamSchema.safeParse('bad slug!').success, false);
});

test('Public Services & Lawyers endpoints require no auth, filter isPublished: true, and handle 400/404', async (t) => {
  const serviceId = new mongoose.Types.ObjectId();
  const lawyerId = new mongoose.Types.ObjectId();
  let capturedServiceFilter: Record<string, unknown> | undefined;
  let capturedLawyerFilter: Record<string, unknown> | undefined;

  t.mock.method(Service, 'find', (filter: Record<string, unknown>) => {
    capturedServiceFilter = filter;
    return {
      select: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => [{ _id: serviceId, title: { en: 'Litigation' } }],
          }),
        }),
      }),
    };
  });
  t.mock.method(Service, 'countDocuments', async () => 1);
  t.mock.method(Service, 'findOne', (filter: { _id?: string; isPublished?: boolean }) => ({
    select: async () =>
      filter._id === serviceId.toString() && filter.isPublished === true
        ? { _id: serviceId, title: { en: 'Litigation' } }
        : null,
  }));

  t.mock.method(Lawyer, 'find', (filter: Record<string, unknown>) => {
    capturedLawyerFilter = filter;
    return {
      select: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => [{ _id: lawyerId, name: { en: 'Tarek Mansour' } }],
          }),
        }),
      }),
    };
  });
  t.mock.method(Lawyer, 'countDocuments', async () => 1);
  t.mock.method(Lawyer, 'findOne', (filter: { _id?: string; isPublished?: boolean }) => ({
    select: async () =>
      filter._id === lawyerId.toString() && filter.isPublished === true
        ? { _id: lawyerId, name: { en: 'Tarek Mansour' } }
        : null,
  }));

  await withTestServer(async (baseUrl) => {
    const servicesRes = await fetch(`${baseUrl}/api/v1/public/services?page=1&limit=10`);
    assert.equal(servicesRes.status, 200);
    assert.equal(capturedServiceFilter?.isPublished, true);

    const serviceDetailRes = await fetch(`${baseUrl}/api/v1/public/services/${serviceId.toString()}`);
    assert.equal(serviceDetailRes.status, 200);

    const missingServiceRes = await fetch(
      `${baseUrl}/api/v1/public/services/${new mongoose.Types.ObjectId().toString()}`,
    );
    assert.equal(missingServiceRes.status, 404);

    const badServiceIdRes = await fetch(`${baseUrl}/api/v1/public/services/not-an-id`);
    assert.equal(badServiceIdRes.status, 400);

    const lawyersRes = await fetch(`${baseUrl}/api/v1/public/lawyers?featured=true`);
    assert.equal(lawyersRes.status, 200);
    assert.equal(capturedLawyerFilter?.isPublished, true);
    assert.equal(capturedLawyerFilter?.isFeatured, true);

    const lawyerDetailRes = await fetch(`${baseUrl}/api/v1/public/lawyers/${lawyerId.toString()}`);
    assert.equal(lawyerDetailRes.status, 200);

    const badLawyerIdRes = await fetch(`${baseUrl}/api/v1/public/lawyers/bad-id`);
    assert.equal(badLawyerIdRes.status, 400);
  });
});

test('Public Courses endpoints enforce isPublished: true, support search/filter/pagination, and omit protected lesson media', async (t) => {
  const courseId = new mongoose.Types.ObjectId();
  const lessonId = new mongoose.Types.ObjectId();
  let capturedCourseFilter: Record<string, unknown> | undefined;
  let capturedLessonSelect = '';

  t.mock.method(Course, 'find', (filter: Record<string, unknown>) => {
    capturedCourseFilter = filter;
    return {
      select: () => ({
        populate: () => ({
          sort: () => ({
            skip: () => ({
              limit: async () => [
                {
                  _id: courseId,
                  title: { en: 'Contract Drafting' },
                  slug: 'contract-drafting',
                  pricingType: 'paid',
                  price: 1500,
                  currency: 'EGP',
                },
              ],
            }),
          }),
        }),
      }),
    };
  });
  t.mock.method(Course, 'countDocuments', async () => 1);

  t.mock.method(Course, 'findOne', (filter: { slug?: string; isPublished?: boolean }) => ({
    select: () => ({
      populate: async () =>
        filter.slug === 'contract-drafting' && filter.isPublished === true
          ? {
              _id: courseId,
              title: { en: 'Contract Drafting' },
              slug: 'contract-drafting',
              pricingType: 'paid',
              price: 1500,
              currency: 'EGP',
            }
          : null,
    }),
  }));

  t.mock.method(Lesson, 'find', () => ({
    select: (fields: string) => {
      capturedLessonSelect = fields;
      return {
        sort: async () => [
          {
            _id: lessonId,
            title: { en: 'Module 1: Intro' },
            order: 1,
          },
        ],
      };
    },
  }));

  await withTestServer(async (baseUrl) => {
    // 1. List courses with filter + search + pagination
    const listRes = await fetch(
      `${baseUrl}/api/v1/public/courses?pricingType=paid&search=contract&page=1&limit=5`,
    );
    assert.equal(listRes.status, 200);
    assert.equal(capturedCourseFilter?.isPublished, true);
    assert.equal(capturedCourseFilter?.pricingType, 'paid');
    assert.ok(Array.isArray(capturedCourseFilter?.$or));

    // 2. Get published course by slug -> includes curriculumPreview without sampleVideo/attachments
    const detailRes = await fetch(`${baseUrl}/api/v1/public/courses/contract-drafting`);
    assert.equal(detailRes.status, 200);
    const detailJson = (await detailRes.json()) as {
      data: {
        course: { slug: string };
        curriculumPreview: Array<Record<string, unknown>>;
      };
    };
    assert.equal(detailJson.data.course.slug, 'contract-drafting');
    assert.equal(detailJson.data.curriculumPreview.length, 1);
    assert.equal(capturedLessonSelect, 'title description order');
    assert.equal(detailJson.data.curriculumPreview[0]?.sampleVideo, undefined);
    assert.equal(detailJson.data.curriculumPreview[0]?.attachments, undefined);

    // 3. Unpublished / missing slug -> 404
    const missingRes = await fetch(`${baseUrl}/api/v1/public/courses/unpublished-course`);
    assert.equal(missingRes.status, 404);

    // 4. Invalid slug -> 400
    const badSlugRes = await fetch(`${baseUrl}/api/v1/public/courses/invalid!slug`);
    assert.equal(badSlugRes.status, 400);
  });
});
