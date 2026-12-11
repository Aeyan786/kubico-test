import express from 'express';
import * as staff from '../controllers/staff.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as schemas from '../validators/staff.validators.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

// Staff management is admin-only.
router.use(authenticate, authorize(ROLES.ADMIN));

router.post('/', validate(schemas.create), staff.create);
router.get('/', staff.list);
router.get('/:id', validate(schemas.byId), staff.getById);
router.patch('/:id', validate(schemas.update), staff.update);
router.patch('/:id/status', validate(schemas.setStatus), staff.setStatus);
router.delete('/:id', validate(schemas.byId), staff.remove);

export default router;
