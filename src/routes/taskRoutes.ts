import { Router } from 'express'
import { TaskController } from '../controllers/taskController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const controller = new TaskController()

router.use(authMiddleware)

router.get('/projetos/:projetoId/tarefas', controller.listar.bind(controller))
router.post('/projetos/:projetoId/tarefas', controller.criar.bind(controller))
router.put('/tarefas/:id', controller.atualizar.bind(controller))
router.patch('/tarefas/:id/mover', controller.mover.bind(controller))
router.delete('/tarefas/:id', controller.deletar.bind(controller))

export default router
