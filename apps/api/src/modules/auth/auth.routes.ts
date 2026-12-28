import { Router } from 'express'
import { postUserRegister, userLogin } from './auth.controller'

const router: Router = Router()

router.post('/register', postUserRegister)
router.post('/login', userLogin)

export default router