import { Request } from 'express'
import { Socket } from 'socket.io'

export enum TaskStatus {
  TODO = 'TODO',
  DOING = 'DOING',
  DONE = 'DONE',
}

export interface UsuarioPayload {
  id: string
  nome: string
  email: string
}

export interface AuthRequest extends Request {
  usuario?: UsuarioPayload
}

export interface AuthenticatedSocket extends Socket {
  usuario?: UsuarioPayload
}

export interface CriarTarefaInput {
  titulo: string
  descricao?: string
  status?: TaskStatus
  projetoId: string
  responsavelId?: string
}

export interface AtualizarTarefaInput {
  titulo?: string
  descricao?: string
  status?: TaskStatus
  ordem?: number
  responsavelId?: string | null
}

export interface ServerToClientEvents {
  'tarefa:criada': (tarefa: unknown) => void
  'tarefa:atualizada': (tarefa: unknown) => void
  'tarefa:deletada': (tarefaId: string) => void
  'tarefa:movida': (tarefa: unknown) => void
}

export interface ClientToServerEvents {
  'sala:entrar': (projetoId: string) => void
  'sala:sair': (projetoId: string) => void
}
