import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { UsuarioPayload, AuthenticatedSocket } from '../types'

let io: Server

export function setupWebSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
    },
  })

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token

    if (!token) {
      return next(new Error('Token de autenticacao nao fornecido'))
    }

    try {
      const decoded = jwt.verify(token as string, env.JWT_SECRET) as UsuarioPayload
      ;(socket as AuthenticatedSocket).usuario = decoded
      next()
    } catch {
      next(new Error('Token invalido ou expirado'))
    }
  })

  io.on('connection', (socket: Socket) => {
    const authSocket = socket as AuthenticatedSocket
    console.log(`[WS] Usuario conectado: ${authSocket.usuario?.nome} (${authSocket.usuario?.email})`)

    socket.on('sala:entrar', (projetoId: string) => {
      socket.join(`projeto:${projetoId}`)
      console.log(`[WS] ${authSocket.usuario?.nome} entrou na sala projeto:${projetoId}`)
    })

    socket.on('sala:sair', (projetoId: string) => {
      socket.leave(`projeto:${projetoId}`)
      console.log(`[WS] ${authSocket.usuario?.nome} saiu da sala projeto:${projetoId}`)
    })

    socket.on('disconnect', () => {
      console.log(`[WS] Usuario desconectado: ${authSocket.usuario?.nome}`)
    })
  })

  return io
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.io nao foi inicializado. Chame setupWebSocket primeiro.')
  }
  return io
}

export function broadcastParaProjeto(projetoId: string, evento: string, dados: unknown): void {
  const server = getIO()
  server.to(`projeto:${projetoId}`).emit(evento, dados)
}
