import { Router } from 'express'
import manageRoutes from './manage.routes'
import publicRoutes from './public.routes'

const router = Router()

router.use('/manage', manageRoutes)
router.use('/', publicRoutes)

export default router
