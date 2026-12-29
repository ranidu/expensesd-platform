import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth';
import { getMe, patchMe } from './users.controller';

const router: Router = Router();

router.get('/', requireAuth, getMe);
router.patch('/', requireAuth, patchMe);

export default router;
