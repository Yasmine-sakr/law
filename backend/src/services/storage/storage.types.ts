import type { Readable } from 'node:stream';
import type { UploadFolder } from '../../constants/upload';

export interface UploadFileInput {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface StoredFileMeta {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface FileByteRange {
  start: number;
  end: number;
}

/**
 * Replaceable storage abstraction.
 * Business logic depends on this interface so local storage can be swapped for cloud storage later.
 */
export interface StorageService {
  save(file: UploadFileInput, folder: UploadFolder): Promise<StoredFileMeta>;
  delete(storageKey: string, folder: UploadFolder): Promise<void>;
  getFileSize(storageKey: string, folder: UploadFolder): Promise<number>;
  getStream(storageKey: string, folder: UploadFolder, range?: FileByteRange): Readable;
}
