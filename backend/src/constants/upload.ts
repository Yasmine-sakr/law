export type UploadCategory = 'image' | 'document' | 'video';
export type UploadFolder = 'public' | 'lessons';

export interface UploadRule {
  maxBytes: number;
  maxSizeLabel: string;
  allowedExtensions: readonly string[];
  allowedMimeTypes: readonly string[];
}

export const UPLOAD_RULES: Record<UploadCategory, UploadRule> = {
  image: {
    maxBytes: 5 * 1024 * 1024, // 5 MB
    maxSizeLabel: '5 MB',
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  document: {
    maxBytes: 15 * 1024 * 1024, // 15 MB
    maxSizeLabel: '15 MB',
    allowedExtensions: ['.pdf', '.doc', '.docx', '.ppt', '.pptx'],
    allowedMimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ],
  },
  video: {
    maxBytes: 50 * 1024 * 1024, // 50 MB
    maxSizeLabel: '50 MB',
    allowedExtensions: ['.mp4', '.webm'],
    allowedMimeTypes: ['video/mp4', 'video/webm'],
  },
};

/**
 * Strict flat UUID filename patterns (prevents directory separators or path traversal).
 */
export const UUID_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i;

export const PUBLIC_IMAGE_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/i;

export const PUBLIC_IMAGE_CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
