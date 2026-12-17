import { Router } from 'express';
import * as publicController from './public.controller';

export const publicRouter = Router();

publicRouter.get('/home', publicController.getHome);
publicRouter.get('/services', publicController.listServices);
publicRouter.get('/services/:id', publicController.getService);
publicRouter.get('/lawyers', publicController.listLawyers);
publicRouter.get('/lawyers/:id', publicController.getLawyer);
publicRouter.get('/courses', publicController.listCourses);
publicRouter.get('/courses/:slug', publicController.getCourseBySlug);
