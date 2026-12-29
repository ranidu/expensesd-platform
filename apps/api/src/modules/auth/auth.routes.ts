import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth';
import { postUserRegister, userLogin, userLogout } from './auth.controller';

const router: Router = Router();

router.post('/register', postUserRegister);
router.post('/login', userLogin);
router.post('/logout', requireAuth, userLogout);

export default router;
