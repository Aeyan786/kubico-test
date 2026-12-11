import express from 'express';
import * as portal from '../controllers/portal.controller.js';
import { authenticate, authorize, loadClientContext } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

// My Kubico: clients only, scoped to their own records.
router.use(authenticate, authorize(ROLES.CLIENT), loadClientContext);

router.get('/me', portal.me);
router.get('/projects', portal.listProjects);
router.get('/projects/:id', validate({ params: idParams }), portal.getProject);

export default router;
