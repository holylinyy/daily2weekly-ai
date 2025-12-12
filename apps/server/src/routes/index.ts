import Router from '@koa/router'
import systemRouter from './system.js'
import tagsRouter from './tags.js'
import dailiesRouter from './dailies.js'
import weekliesRouter from './weeklies.js'

const router = new Router()

router.use(systemRouter.routes(), systemRouter.allowedMethods())
router.use(tagsRouter.routes(), tagsRouter.allowedMethods())
router.use(dailiesRouter.routes(), dailiesRouter.allowedMethods())
router.use(weekliesRouter.routes(), weekliesRouter.allowedMethods())

export default router

