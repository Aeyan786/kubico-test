import express from 'express';
import * as projects from '../controllers/project.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as schemas from '../validators/project.validators.js';
import { STUDIO_ROLES } from '../config/roles.js';

const router = express.Router();

router.use(authenticate, authorize(...STUDIO_ROLES));

router.post('/', validate(schemas.create), projects.create);
router.get('/', projects.list);
router.get('/:id', validate(schemas.byId), projects.getById);
router.patch('/:id', validate(schemas.update), projects.update);
router.delete('/:id', validate(schemas.byId), projects.remove);

export default router;
