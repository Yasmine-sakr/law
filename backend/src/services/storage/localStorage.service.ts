import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { UUID_FILENAME_REGEX, type UploadFolder } from '../../constants/upload';
import { AppError } from '../../utils/AppError';
import type {
  FileByteRange,
  StorageService,
  StoredFileMeta,
  UploadFileInput,
} from './storage.types';

/**
 * Local disk storage implementation for the prototype.
 * Separates `uploads/public` and `uploads/lessons` and enforces UUID filenames.
 */
export class LocalStorageService implements StorageService {
  private readonly baseDir: string;

  constructor(baseDir = path.resolve(process.cwd(), 'uploads')) {
    this.baseDir = path.resolve(baseDir);
  }

  private getFolderRoot(folder: UploadFolder): string {
    return path.resolve(this.baseDir, folder);
  }

  /**
   * Resolves a storageKey safely inside the target folder root, blocking path traversal.
   */
  public resolveSafePath(folder: UploadFolder, storageKey: string): string {
    if (!UUID_FILENAME_REGEX.test(storageKey)) {
      throw new AppError('Invalid file key.', 400, 'INVALID_FILE_KEY');
    }

    const safeName = path.basename(storageKey);
    const folderRoot = this.getFolderRoot(folder);
    const resolved = path.resolve(folderRoot, safeName);

    if (!resolved.startsWith(folderRoot + path.sep)) {
      throw new AppError('Invalid file path.', 400, 'INVALID_FILE_PATH');
    }

    return resolved;
  }

  public async save(file: UploadFileInput, folder: UploadFolder): Promise<StoredFileMeta> {
    const folderRoot = this.getFolderRoot(folder);
    await fsp.mkdir(folderRoot, { recursive: true });

    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = /^\.[a-z0-9]+$/.test(ext) ? ext : '';
    if (!safeExt) {
      throw new AppError('File extension is missing or invalid.', 400, 'INVALID_FILE_EXTENSION');
    }

    const storageKey = `${crypto.randomUUID()}${safeExt}`;
    const targetPath = this.resolveSafePath(folder, storageKey);

    await fsp.writeFile(targetPath, file.buffer);

    return {
      storageKey,
      originalName: path.basename(file.originalname),
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  public async delete(storageKey: string, folder: UploadFolder): Promise<void> {
    const targetPath = this.resolveSafePath(folder, storageKey);
    try {
      await fsp.unlink(targetPath);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }

  public async getFileSize(storageKey: string, folder: UploadFolder): Promise<number> {
    const targetPath = this.resolveSafePath(folder, storageKey);
    try {
      const stat = await fsp.stat(targetPath);
      if (!stat.isFile()) {
        throw new AppError('File not found.', 404, 'FILE_NOT_FOUND');
      }
      return stat.size;
    } catch (error: unknown) {
      if (error instanceof AppError) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'ENOENT'
      ) {
        throw new AppError('File not found.', 404, 'FILE_NOT_FOUND');
      }
      throw error;
    }
  }

  public getStream(storageKey: string, folder: UploadFolder, range?: FileByteRange): Readable {
    const targetPath = this.resolveSafePath(folder, storageKey);
    return range
      ? fs.createReadStream(targetPath, { start: range.start, end: range.end })
      : fs.createReadStream(targetPath);
  }
}
