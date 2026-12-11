import express from 'express';
import * as clients from '../controllers/client.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as schemas from '../validators/client.validators.js';
import { STUDIO_ROLES } from '../config/roles.js';

const router = express.Router();

router.use(authenticate, authorize(...STUDIO_ROLES));

router.post('/', validate(schemas.create), clients.create);
router.get('/', clients.list);
router.get('/:id', validate(schemas.byId), clients.getById);
router.patch('/:id', validate(schemas.update), clients.update);
router.delete('/:id', validate(schemas.byId), clients.remove);

export default router;
