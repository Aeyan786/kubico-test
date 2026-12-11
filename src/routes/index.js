import express from 'express';
import { sendSuccess } from '../utils/http.js';
import authRoutes from './auth.routes.js';
import staffRoutes from './staff.routes.js';
import clientRoutes from './client.routes.js';
import projectRoutes from './project.routes.js';
import portalRoutes from './portal.routes.js';

const router = express.Router();

router.get('/health', (req, res) => sendSuccess(res, { status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/clients', clientRoutes);
router.use('/projects', projectRoutes);
router.use('/portal', portalRoutes);

export default router;
