import { Response } from 'express'
import { AuthRequest } from '../types'
import { TaskService } from '../services/taskService'
import { broadcastParaProjeto } from '../websocket/handler'

const taskService = new TaskService()

export class TaskController {
  async listar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const projetoId = req.params.projetoId as string
      const tarefas = await taskService.listarPorProjeto(projetoId)
      res.json(tarefas)
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao listar tarefas' })
    }
  }

  async criar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const tarefa = await taskService.criar(req.body)
      broadcastParaProjeto(tarefa.projetoId, 'tarefa:criada', tarefa)
      res.status(201).json(tarefa)
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao criar tarefa' })
    }
  }

  async atualizar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = req.params.id as string
      const tarefa = await taskService.atualizar(id, req.body)

      if (!tarefa) {
        res.status(404).json({ erro: 'Tarefa nao encontrada' })
        return
      }

      broadcastParaProjeto(tarefa.projetoId, 'tarefa:atualizada', tarefa)
      res.json(tarefa)
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao atualizar tarefa' })
    }
  }

  async mover(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = req.params.id as string
      const { status, ordem } = req.body

      const tarefa = await taskService.mover(id, status, ordem)

      if (!tarefa) {
        res.status(404).json({ erro: 'Tarefa nao encontrada' })
        return
      }

      broadcastParaProjeto(tarefa.projetoId, 'tarefa:movida', tarefa)
      res.json(tarefa)
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao mover tarefa' })
    }
  }

  async deletar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = req.params.id as string
      const tarefa = await taskService.deletar(id)

      if (!tarefa) {
        res.status(404).json({ erro: 'Tarefa nao encontrada' })
        return
      }

      broadcastParaProjeto(tarefa.projetoId, 'tarefa:deletada', { id: tarefa.id })
      res.status(204).send()
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao deletar tarefa' })
    }
  }
}
