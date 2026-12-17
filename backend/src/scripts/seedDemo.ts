import { env } from '../config/env';

const BASE_URL = `http://127.0.0.1:${env.PORT}/api/v1`;

/**
 * Generates a valid minimal PDF 1.4 document buffer.
 */
function createValidSamplePdfBuffer(title: string): Buffer {
  const safeText = title.replace(/[()\\]/g, '');
  const streamContent = `BT /F1 16 Tf 50 740 Td (${safeText}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Generates a valid minimal ISO Base Media File (MP4) with ftyp, moov(mvhd), and mdat boxes.
 */
function createValidSampleMp4Buffer(): Buffer {
  function box(type: string, payload: Buffer): Buffer {
    const header = Buffer.alloc(8);
    header.writeUInt32BE(8 + payload.length, 0);
    header.write(type, 4, 4, 'ascii');
    return Buffer.concat([header, payload]);
  }

  // ftyp box: major_brand='isom', minor_version=512, compatible_brands=['isom','iso2','mp41']
  const ftypPayload = Buffer.alloc(20);
  ftypPayload.write('isom', 0, 4, 'ascii');
  ftypPayload.writeUInt32BE(512, 4);
  ftypPayload.write('isom', 8, 4, 'ascii');
  ftypPayload.write('iso2', 12, 4, 'ascii');
  ftypPayload.write('mp41', 16, 4, 'ascii');
  const ftyp = box('ftyp', ftypPayload);

  // mvhd box (version 0, 100 bytes payload)
  const mvhdPayload = Buffer.alloc(100);
  mvhdPayload.writeUInt32BE(1000, 12); // timescale = 1000
  mvhdPayload.writeUInt32BE(1000, 16); // duration = 1s
  mvhdPayload.writeUInt32BE(0x00010000, 20); // rate = 1.0
  mvhdPayload.writeUInt16BE(0x0100, 24); // volume = 1.0
  mvhdPayload.writeUInt32BE(0x00010000, 36); // matrix[0]
  mvhdPayload.writeUInt32BE(0x00010000, 52); // matrix[4]
  mvhdPayload.writeUInt32BE(0x40000000, 68); // matrix[8]
  mvhdPayload.writeUInt32BE(1, 96); // next_track_ID
  const mvhd = box('mvhd', mvhdPayload);
  const moov = box('moov', mvhd);

  // mdat box with 1024 bytes payload for HTTP Range seeking tests
  const mdat = box('mdat', Buffer.alloc(1024, 0xaa));

  return Buffer.concat([ftyp, moov, mdat]);
}

async function apiJson<T>(
  path: string,
  options: RequestInit = {},
  cookie?: string,
): Promise<{ status: number; data: T; setCookie?: string }> {
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(cookie ? { Cookie: cookie } : {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = (await res.json()) as {
    success: boolean;
    data: T;
    error?: { message?: string; code?: string };
  };

  if (!res.ok || !payload.success) {
    throw new Error(
      `API ${options.method ?? 'GET'} ${path} failed (${res.status}): ${payload.error?.message ?? 'Unknown error'}`,
    );
  }

  const rawCookie = res.headers.get('set-cookie');
  const extractedCookie = rawCookie ? rawCookie.split(';')[0] : undefined;

  return { status: res.status, data: payload.data, setCookie: extractedCookie };
}

async function seedDemo(): Promise<void> {
  const adminEmail = env.ADMIN_SEED_EMAIL;
  const adminPassword = env.ADMIN_SEED_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in .env');
  }

  // 1. Login as existing seeded admin
  const loginRes = await apiJson<{ user: { id: string; role: string } }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: adminEmail, password: adminPassword }),
  });

  const adminCookie = loginRes.setCookie;
  if (!adminCookie) {
    throw new Error('Failed to receive HttpOnly session cookie from admin login.');
  }

  const created = {
    services: 0,
    lawyers: 0,
    courses: 0,
    lessons: 0,
    videos: 0,
    files: 0,
    students: 0,
    enrollments: 0,
    consultations: 0,
  };

  // 2. Seed 3 Services (idempotent by English title)
  const existingServices = (
    await apiJson<{ services: Array<{ _id: string; title: { en?: string } }> }>(
      '/admin/services',
      {},
      adminCookie,
    )
  ).data.services;

  const demoServices = [
    {
      title: { ar: 'الاستشارات القانونية للشركات', en: 'Corporate & Commercial Advisory' },
      description: {
        ar: 'تأسيس الشركات، صياغة عقود الشراكة، الحوكمة، والتمثيل القانوني أمام الجهات التجارية.',
        en: 'Company formation, partnership agreements, corporate governance, and commercial legal representation.',
      },
      displayOrder: 1,
    },
    {
      title: { ar: 'صياغة ومراجعة العقود', en: 'Contract Drafting & Review' },
      description: {
        ar: 'إعداد ومراجعة العقود المدنية والتجارية وعقود العمل بدقة تحمي مصالح الأطراف وتقلل المخاطر.',
        en: 'Precise drafting and review of civil, commercial, and employment agreements to minimize legal risk.',
      },
      displayOrder: 2,
    },
    {
      title: { ar: 'التقاضي وتسوية المنازعات', en: 'Litigation & Dispute Resolution' },
      description: {
        ar: 'التمثيل القضائي أمام المحاكم المختصة والتحكيم التجاري وتسوية النزاعات بطرق احترافية.',
        en: 'Courtroom representation, commercial arbitration, and structured dispute resolution services.',
      },
      displayOrder: 3,
    },
  ];

  for (const svc of demoServices) {
    const exists = existingServices.some((s) => s.title.en === svc.title.en);
    if (!exists) {
      await apiJson(
        '/admin/services',
        {
          method: 'POST',
          body: JSON.stringify({ ...svc, isPublished: true, isFeatured: true }),
        },
        adminCookie,
      );
      created.services += 1;
    }
  }

  // 3. Seed 3 Lawyers (idempotent by English name)
  let lawyers = (
    await apiJson<{ lawyers: Array<{ _id: string; name: { en?: string } }> }>(
      '/admin/lawyers',
      {},
      adminCookie,
    )
  ).data.lawyers;

  const demoLawyers = [
    {
      name: { ar: 'د. طارق منصور', en: 'Dr. Tarek Mansour' },
      professionalTitle: { ar: 'الشريك المؤسس', en: 'Managing Partner' },
      specialization: { ar: 'قانون الشركات والتحكيم التجاري', en: 'Corporate Law & Arbitration' },
      bio: {
        ar: 'خبرة تمتد لأكثر من 18 عاماً في قضايا الشركات والتحكيم الدولي وصياغة العقود التجارية.',
        en: 'Over 18 years advising corporations on M&A, commercial arbitration, and complex contracts.',
      },
      experienceYears: 18,
      qualifications: {
        ar: ['دكتوراه في القانون التجاري', 'محكم تجاري معتمد'],
        en: ['Ph.D. in Commercial Law', 'Certified Commercial Arbitrator'],
      },
      displayOrder: 1,
    },
    {
      name: { ar: 'أ. نادية الشريف', en: 'Nadia El-Sharif' },
      professionalTitle: { ar: 'مستشار قانوني أول', en: 'Senior Legal Counsel' },
      specialization: { ar: 'القانون المدني والعقود', en: 'Civil Law & Contracts' },
      bio: {
        ar: 'متخصصة في صياغة العقود العقارية والتجارية وتسوية المنازعات المدنية.',
        en: 'Specializes in real estate, commercial contract negotiation, and civil litigation.',
      },
      experienceYears: 12,
      qualifications: {
        ar: ['ماجستير القانون الخاص', 'عضو نقابة المحامين'],
        en: ['LL.M. in Private Law', 'Bar Association Member'],
      },
      displayOrder: 2,
    },
    {
      name: { ar: 'أ. كريم سليمان', en: 'Karim Soliman' },
      professionalTitle: { ar: 'محامٍ ومحاضر قانوني', en: 'Attorney & Legal Trainer' },
      specialization: { ar: 'قانون العمل والتشريعات العمالية', en: 'Labor & Employment Law' },
      bio: {
        ar: 'يجمع بين الممارسة العملية في قضايا العمل وتقديم الدورات التدريبية التطبيقية.',
        en: 'Combines practical employment litigation experience with applied legal training.',
      },
      experienceYears: 9,
      qualifications: {
        ar: ['ليسانس الحقوق', 'دبلوم قانون العمل'],
        en: ['LL.B.', 'Diploma in Labor Law'],
      },
      displayOrder: 3,
    },
  ];

  for (const law of demoLawyers) {
    const exists = lawyers.some((l) => l.name.en === law.name.en);
    if (!exists) {
      await apiJson(
        '/admin/lawyers',
        {
          method: 'POST',
          body: JSON.stringify({ ...law, isPublished: true, isFeatured: true }),
        },
        adminCookie,
      );
      created.lawyers += 1;
    }
  }

  lawyers = (
    await apiJson<{ lawyers: Array<{ _id: string; name: { en?: string } }> }>(
      '/admin/lawyers',
      {},
      adminCookie,
    )
  ).data.lawyers;

  const findLawyerId = (enName: string) =>
    lawyers.find((l) => l.name.en === enName)?._id;

  // 4. Seed 3 Courses + Lessons + Media
  let courses = (
    await apiJson<{ courses: Array<{ _id: string; slug: string }> }>(
      '/admin/courses',
      {},
      adminCookie,
    )
  ).data.courses;

  const demoCourses = [
    {
      title: { ar: 'الصياغة العملية للعقود', en: 'Practical Contract Drafting' },
      slug: 'practical-contract-drafting',
      description: {
        ar: 'دورة تطبيقية تتناول أركان العقد، البنود الجوهرية، وتجنب الثغرات القانونية.',
        en: 'Hands-on training covering contract structure, key clauses, and avoiding drafting pitfalls.',
      },
      duration: { ar: '6 ساعات', en: '6 Hours' },
      pricingType: 'paid' as const,
      price: 1500,
      currency: 'EGP',
      instructorId: findLawyerId('Nadia El-Sharif'),
      lessons: [
        {
          title: { ar: 'أركان العقد وهيكلته', en: 'Contract Elements & Structure' },
          description: {
            ar: 'مقدمة عملية حول الديباجة والتعريفات والتزامات الأطراف.',
            en: 'Practical introduction to recitals, definitions, and party obligations.',
          },
          order: 1,
          withVideo: true,
          pdfTitle: 'Contract Elements Handout',
        },
        {
          title: {
            ar: 'صياغة بنود التعويض وإنهاء العقد',
            en: 'Drafting Indemnity & Termination Clauses',
          },
          description: {
            ar: 'كيفية صياغة بنود المسؤولية والشرط الجزائي وإنهاء التعاقد.',
            en: 'How to draft liability caps, liquidated damages, and termination rights.',
          },
          order: 2,
          withVideo: true,
          pdfTitle: 'Indemnity Clause Template',
        },
        {
          title: { ar: 'مراجعة عملية لنموذج عقد تجاري', en: 'Practical Commercial Contract Review' },
          description: {
            ar: 'تطبيق عملي على اكتشاف الثغرات في عقود التوريد.',
            en: 'Applied walkthrough spotting legal gaps in supply agreements.',
          },
          order: 3,
          withVideo: false,
        },
      ],
    },
    {
      title: { ar: 'أساسيات قانون الشركات', en: 'Corporate Law Fundamentals' },
      slug: 'corporate-law-fundamentals',
      description: {
        ar: 'مدخل عملي لفهم أنواع الشركات، تأسيسها، وحوكمة مجالس الإدارة.',
        en: 'Practical introduction to company structures, incorporation, and board governance.',
      },
      duration: { ar: '4 ساعات', en: '4 Hours' },
      pricingType: 'free' as const,
      currency: 'EGP',
      instructorId: findLawyerId('Dr. Tarek Mansour'),
      lessons: [
        {
          title: {
            ar: 'أنواع الشركات واختيار الشكل القانوني',
            en: 'Company Types & Legal Structures',
          },
          description: {
            ar: 'مقارنة بين شركات الأشخاص وشركات الأموال.',
            en: 'Comparing partnerships, LLCs, and joint-stock companies.',
          },
          order: 1,
          withVideo: true,
          pdfTitle: 'Corporate Structures Summary',
        },
        {
          title: { ar: 'التزامات الشركاء وحوكمة الشركات', en: 'Shareholder Obligations & Governance' },
          description: {
            ar: 'قواعد الجمعيات العمومية وصلاحيات المديرين.',
            en: 'General assembly rules and director fiduciary duties.',
          },
          order: 2,
          withVideo: false,
        },
      ],
    },
    {
      title: { ar: 'تطبيقات عملية في قانون العمل', en: 'Labor Law in Practice' },
      slug: 'labor-law-in-practice',
      description: {
        ar: 'شرح عملي لعقود العمل، الإجازات، والفصل التعسفي وفقاً للقانون.',
        en: 'Applied guide to employment contracts, leave policies, and wrongful termination disputes.',
      },
      duration: { ar: '5 ساعات', en: '5 Hours' },
      pricingType: 'paid' as const,
      price: 950,
      currency: 'EGP',
      instructorId: findLawyerId('Karim Soliman'),
      lessons: [
        {
          title: {
            ar: 'عقود العمل المحددة وغير المحددة المدة',
            en: 'Fixed-Term vs. Indefinite Employment Contracts',
          },
          description: {
            ar: 'الضوابط القانونية لفترة الاختبار وتجديد العقود.',
            en: 'Legal rules for probation periods and contract renewals.',
          },
          order: 1,
          withVideo: false,
          pdfTitle: 'Employment Contract Guide',
        },
        {
          title: { ar: 'إجراءات التحقيق والجزاءات التأديبية', en: 'Disciplinary Investigations & Procedures' },
          description: {
            ar: 'المدد القانونية للتحقيق وضمانات العامل.',
            en: 'Statutory investigation timelines and employee protections.',
          },
          order: 2,
          withVideo: false,
        },
      ],
    },
  ];

  const mp4Buffer = createValidSampleMp4Buffer();

  for (const c of demoCourses) {
    let courseId = courses.find((item) => item.slug === c.slug)?._id;
    if (!courseId) {
      const { lessons: _lessons, ...coursePayload } = c;
      const createdCourse = await apiJson<{ course: { _id: string } }>(
        '/admin/courses',
        {
          method: 'POST',
          body: JSON.stringify({
            ...coursePayload,
            isPublished: true,
            isFeatured: true,
          }),
        },
        adminCookie,
      );
      courseId = createdCourse.data.course._id;
      created.courses += 1;
    }

    const existingLessons = (
      await apiJson<{
        lessons: Array<{
          _id: string;
          order: number;
          sampleVideo?: unknown;
          attachments?: unknown[];
        }>;
      }>(`/admin/courses/${courseId}/lessons`, {}, adminCookie)
    ).data.lessons;

    for (const l of c.lessons) {
      let lesson = existingLessons.find((ex) => ex.order === l.order);
      if (!lesson) {
        const createdLesson = await apiJson<{
          lesson: { _id: string; order: number; sampleVideo?: unknown; attachments?: unknown[] };
        }>(
          `/admin/courses/${courseId}/lessons`,
          {
            method: 'POST',
            body: JSON.stringify({
              title: l.title,
              description: l.description,
              order: l.order,
              isPublished: true,
            }),
          },
          adminCookie,
        );
        lesson = createdLesson.data.lesson;
        created.lessons += 1;
      }

      if (l.withVideo && !lesson.sampleVideo) {
        const videoForm = new FormData();
        videoForm.append(
          'video',
          new Blob([new Uint8Array(mp4Buffer)], { type: 'video/mp4' }),
          `${c.slug}-lesson-${l.order}.mp4`,
        );
        await apiJson(
          `/admin/lessons/${lesson._id}/video`,
          { method: 'POST', body: videoForm },
          adminCookie,
        );
        created.videos += 1;
      }

      if (l.pdfTitle && (!lesson.attachments || lesson.attachments.length === 0)) {
        const pdfBuffer = createValidSamplePdfBuffer(l.pdfTitle);
        const fileForm = new FormData();
        fileForm.append(
          'file',
          new Blob([new Uint8Array(pdfBuffer)], { type: 'application/pdf' }),
          `${c.slug}-lesson-${l.order}.pdf`,
        );
        await apiJson(
          `/admin/lessons/${lesson._id}/files`,
          { method: 'POST', body: fileForm },
          adminCookie,
        );
        created.files += 1;
      }
    }
  }

  // Refresh courses for enrollment
  courses = (
    await apiJson<{ courses: Array<{ _id: string; slug: string }> }>(
      '/admin/courses',
      {},
      adminCookie,
    )
  ).data.courses;

  // 5. Seed Demo Students (1 Approved + 1 Pending)
  let students = (
    await apiJson<{
      students: Array<{ _id: string; email: string; approvalStatus: string }>;
    }>('/admin/students', {}, adminCookie)
  ).data.students;

  const approvedEmail = 'demo.student@lawfirm.example';
  const pendingEmail = 'demo.pending@lawfirm.example';

  if (!students.some((s) => s.email === approvedEmail)) {
    const reg = await apiJson<{ user: { id: string } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Omar Mahmoud (Demo Student)',
        username: 'demo_student',
        email: approvedEmail,
        password: 'DemoStudent123!',
        confirmPassword: 'DemoStudent123!',
      }),
    });
    await apiJson(
      `/admin/students/${reg.data.user.id}/approval`,
      {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus: 'approved' }),
      },
      adminCookie,
    );
    created.students += 1;
  }

  if (!students.some((s) => s.email === pendingEmail)) {
    await apiJson('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Laila Samir (Pending Demo)',
        username: 'demo_pending',
        email: pendingEmail,
        password: 'DemoStudent123!',
        confirmPassword: 'DemoStudent123!',
      }),
    });
    created.students += 1;
  }

  students = (
    await apiJson<{
      students: Array<{ _id: string; email: string; approvalStatus: string }>;
    }>('/admin/students', {}, adminCookie)
  ).data.students;

  const demoStudentId = students.find((s) => s.email === approvedEmail)?._id;
  const enrolledCourseId = courses.find((c) => c.slug === 'practical-contract-drafting')?._id;

  // 6. Seed 1 Active Enrollment (leaving other 2 courses unenrolled for 403 testing)
  if (demoStudentId && enrolledCourseId) {
    const existingEnrollments = (
      await apiJson<{
        enrollments: Array<{ studentId: { _id: string }; courseId: { _id: string } }>;
      }>(`/admin/enrollments?studentId=${demoStudentId}`, {}, adminCookie)
    ).data.enrollments;

    const alreadyEnrolled = existingEnrollments.some(
      (e) => e.courseId?._id === enrolledCourseId,
    );

    if (!alreadyEnrolled) {
      await apiJson(
        '/admin/enrollments',
        {
          method: 'POST',
          body: JSON.stringify({
            studentId: demoStudentId,
            courseId: enrolledCourseId,
            notes: 'Phase 9 Demo Enrollment',
          }),
        },
        adminCookie,
      );
      created.enrollments += 1;
    }
  }

  // 7. Seed 1 Pending Consultation Booking
  const existingConsultations = (
    await apiJson<{ consultations: Array<{ email: string }> }>(
      '/admin/consultations?search=demo.client@example.com',
      {},
      adminCookie,
    )
  ).data.consultations;

  if (!existingConsultations.some((c) => c.email === 'demo.client@example.com')) {
    await apiJson('/public/consultations', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Khaled Mostafa',
        phone: '+201009998877',
        email: 'demo.client@example.com',
        consultationType: 'Corporate & Commercial Law',
        preferredDate: '2026-12-28',
        preferredTime: '14:00',
        description: 'Requesting legal review for a new commercial distribution agreement.',
      }),
    });
    created.consultations += 1;
  }

  console.log('DEMO_SEED_SUMMARY=' + JSON.stringify(created));
}

if (require.main === module) {
  seedDemo().catch((err) => {
    console.error('[DemoSeed] Failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
