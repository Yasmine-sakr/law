import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import type { Request, Response } from 'express';
import { UPLOAD_RULES } from '../src/constants/upload';
import { isAllowedUploadFile, uploadSingleFile } from '../src/middlewares/upload';
import { createPublicMediaHandler } from '../src/modules/media/media.controller';
import { LocalStorageService } from '../src/services/storage/localStorage.service';
import { AppError } from '../src/utils/AppError';

test('UPLOAD_RULES enforces exact prototype size limits', () => {
  assert.equal(UPLOAD_RULES.image.maxBytes, 5 * 1024 * 1024);
  assert.equal(UPLOAD_RULES.document.maxBytes, 15 * 1024 * 1024);
  assert.equal(UPLOAD_RULES.video.maxBytes, 50 * 1024 * 1024);
});

test('isAllowedUploadFile validates extension and MIME type strictly', () => {
  assert.equal(isAllowedUploadFile('image', 'photo.jpg', 'image/jpeg').valid, true);
  assert.equal(isAllowedUploadFile('image', 'photo.webp', 'image/webp').valid, true);
  assert.equal(isAllowedUploadFile('document', 'notes.pdf', 'application/pdf').valid, true);
  assert.equal(isAllowedUploadFile('video', 'sample.mp4', 'video/mp4').valid, true);

  // Reject dangerous or mismatched types
  assert.equal(isAllowedUploadFile('image', 'script.svg', 'image/svg+xml').valid, false);
  assert.equal(isAllowedUploadFile('image', 'malware.exe', 'application/x-msdownload').valid, false);
  assert.equal(isAllowedUploadFile('image', 'spoof.jpg', 'application/pdf').valid, false);
  assert.equal(isAllowedUploadFile('document', 'payload.js', 'application/javascript').valid, false);
  assert.equal(isAllowedUploadFile('video', 'clip.avi', 'video/x-msvideo').valid, false);
});

test('uploadSingleFile rejects files exceeding category size limit', async () => {
  const middleware = uploadSingleFile('image', 'file');
  const oversized = Buffer.alloc(5 * 1024 * 1024 + 10);
  const boundary = '----TestBoundary123';

  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="big.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`,
    ),
    oversized,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const stream = Readable.from(body) as unknown as Request;
  (stream as unknown as { headers: Record<string, string> }).headers = {
    'content-type': `multipart/form-data; boundary=${boundary}`,
    'content-length': String(body.length),
  };

  const err = await new Promise<unknown>((resolve) => {
    middleware(stream, {} as Response, (nextErr?: unknown) => resolve(nextErr));
  });

  assert.ok(err instanceof AppError);
  assert.equal(err.statusCode, 400);
  assert.equal(err.code, 'FILE_TOO_LARGE');
});

test('LocalStorageService generates UUID filenames, separates folders, and blocks path traversal', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lawfirm-storage-test-'));
  try {
    const storage = new LocalStorageService(tempRoot);

    const saved = await storage.save(
      {
        buffer: Buffer.from('fake-image-bytes'),
        originalname: '../../evil-path/avatar.png',
        mimetype: 'image/png',
        size: 16,
      },
      'public',
    );

    // Must ignore user-supplied path and generate UUID.png
    assert.match(saved.storageKey, /^[0-9a-f-]{36}\.png$/);
    assert.equal(saved.originalName, 'avatar.png');

    // Confirm file is in uploads/public and NOT uploads/lessons
    const publicPath = path.join(tempRoot, 'public', saved.storageKey);
    const stat = await fs.stat(publicPath);
    assert.equal(stat.isFile(), true);

    // Stream read back
    const stream = storage.getStream(saved.storageKey, 'public');
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    assert.equal(Buffer.concat(chunks).toString(), 'fake-image-bytes');

    // Path traversal attempts must throw
    assert.throws(() => storage.resolveSafePath('public', '../lessons/secret.mp4'), AppError);
    assert.throws(() => storage.resolveSafePath('public', '..\\lessons\\secret.mp4'), AppError);
    assert.throws(() => storage.resolveSafePath('public', 'nested/file.png'), AppError);

    // Delete works cleanly
    await storage.delete(saved.storageKey, 'public');
    await assert.rejects(() => fs.stat(publicPath));
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('Public media handler serves public images only and blocks lesson media or traversal', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lawfirm-media-test-'));
  try {
    const storage = new LocalStorageService(tempRoot);
    const handler = createPublicMediaHandler(storage);

    const publicImage = await storage.save(
      {
        buffer: Buffer.from('png-data'),
        originalname: 'lawyer.png',
        mimetype: 'image/png',
        size: 8,
      },
      'public',
    );

    const lessonVideo = await storage.save(
      {
        buffer: Buffer.from('mp4-data'),
        originalname: 'lesson1.mp4',
        mimetype: 'video/mp4',
        size: 8,
      },
      'lessons',
    );

    // 1. Valid public image succeeds
    const resStream = new PassThrough();
    const headers: Record<string, string> = {};
    const mockRes = Object.assign(resStream, {
      setHeader(name: string, value: string) {
        headers[name.toLowerCase()] = value;
      },
    }) as unknown as Response;

    const okChunks: Buffer[] = [];
    resStream.on('data', (c) => okChunks.push(Buffer.from(c)));

    await new Promise<void>((resolve, reject) => {
      resStream.on('finish', resolve);
      handler(
        { params: { filename: publicImage.storageKey } } as unknown as Request,
        mockRes,
        (err?: unknown) => {
          if (err) reject(err);
        },
      );
    });

    assert.equal(headers['content-type'], 'image/png');
    assert.equal(headers['x-content-type-options'], 'nosniff');
    assert.equal(Buffer.concat(okChunks).toString(), 'png-data');

    // 2. Lesson video key rejected on public route
    const videoErr = await new Promise<unknown>((resolve) => {
      handler(
        { params: { filename: lessonVideo.storageKey } } as unknown as Request,
        {} as Response,
        (err?: unknown) => resolve(err),
      );
    });
    assert.ok(videoErr instanceof AppError);
    assert.equal(videoErr.statusCode, 400);
    assert.equal(videoErr.code, 'INVALID_FILENAME');

    // 3. Traversal rejected
    const traversalErr = await new Promise<unknown>((resolve) => {
      handler(
        { params: { filename: `../lessons/${publicImage.storageKey}` } } as unknown as Request,
        {} as Response,
        (err?: unknown) => resolve(err),
      );
    });
    assert.ok(traversalErr instanceof AppError);
    assert.equal(traversalErr.statusCode, 400);
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});
