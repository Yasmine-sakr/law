import { Router } from 'express';
import { getPublicMedia } from './media.controller';

export const mediaRouter = Router();

mediaRouter.get('/public/:filename', getPublicMedia);
