import { LocalStorageService } from './localStorage.service';
import type { StorageService } from './storage.types';

export * from './storage.types';
export { LocalStorageService } from './localStorage.service';

export const storageService: StorageService = new LocalStorageService();
