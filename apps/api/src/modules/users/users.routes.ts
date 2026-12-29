import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth';
import { getMe } from './users.controller';

const router: Router = Router();

router.get('/', requireAuth, getMe);

export default router;
