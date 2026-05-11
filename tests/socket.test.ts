import { createServer, Server as HttpServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import { io as Client, Socket as ClientSocket } from 'socket.io-client'
import jwt from 'jsonwebtoken'

const JWT_SECRET = 'test-secret'
const PORT = 4000

function gerarToken(usuario: { id: string; nome: string; email: string }): string {
  return jwt.sign(usuario, JWT_SECRET, { expiresIn: '1h' })
}

describe('WebSocket - Salas de Projeto (Rooms)', () => {
  let httpServer: HttpServer
  let ioServer: SocketServer
  let clienteSocket: ClientSocket | undefined
  let clienteSocket2: ClientSocket | undefined

  const token = gerarToken({ id: 'user-1', nome: 'Teste', email: 'teste@teste.com' })
  const token2 = gerarToken({ id: 'user-2', nome: 'Teste2', email: 'teste2@teste.com' })
  const projetoId = 'projeto-123'

  beforeAll((done) => {
    httpServer = createServer()
    ioServer = new SocketServer(httpServer, {
      cors: { origin: '*' },
    })

    ioServer.use((socket, next) => {
      const t = socket.handshake.auth?.token || socket.handshake.query?.token
      if (!t) return next(new Error('Token nao fornecido'))
      try {
        const decoded = jwt.verify(t as string, JWT_SECRET)
        ;(socket as any).usuario = decoded
        next()
      } catch {
        next(new Error('Token invalido'))
      }
    })

    ioServer.on('connection', (socket) => {
      socket.on('sala:entrar', (projetoId: string) => {
        socket.join(`projeto:${projetoId}`)
      })

      socket.on('sala:sair', (projetoId: string) => {
        socket.leave(`projeto:${projetoId}`)
      })
    })

    httpServer.listen(PORT, done)
  })

  afterAll((done) => {
    if (clienteSocket) clienteSocket.close()
    if (clienteSocket2) clienteSocket2.close()
    ioServer.close()
    httpServer.close(done)
  })

  test('deve conectar com token valido e entrar em uma sala', (done) => {
    const sock = Client(`http://localhost:${PORT}`, {
      auth: { token },
      transports: ['websocket'],
    })
    clienteSocket = sock

    sock.on('connect', () => {
      expect(sock.connected).toBe(true)

      sock.emit('sala:entrar', projetoId)
      expect((sock as any).rooms).toBeDefined()

      done()
    })

    clienteSocket.on('connect_error', (err) => {
      done(err)
    })
  })

  test('deve rejeitar conexao sem token', (done) => {
    const socketSemToken = Client(`http://localhost:${PORT}`, {
      transports: ['websocket'],
    })

    socketSemToken.on('connect_error', (err) => {
      expect(err.message).toBe('Token nao fornecido')
      socketSemToken.close()
      done()
    })
  })

  test('deve receber evento broadcast apenas na sala correta', (done) => {
    const projetoA = 'projeto-a'
    const projetoB = 'projeto-b'

    const socketA = Client(`http://localhost:${PORT}`, {
      auth: { token },
      transports: ['websocket'],
    })

    const socketB = Client(`http://localhost:${PORT}`, {
      auth: { token2 },
      transports: ['websocket'],
    })

    let conectados = 0
    const tentarFinalizar = () => {
      conectados++
      if (conectados < 2) return

      socketA.emit('sala:entrar', projetoA)
      socketB.emit('sala:entrar', projetoB)

      setTimeout(() => {
        let socketBRecebeu = false

        socketB.on('tarefa:criada', () => {
          socketBRecebeu = true
        })

        ioServer.to(`projeto:${projetoA}`).emit('tarefa:criada', {
          id: 'task-1',
          titulo: 'Tarefa no Projeto A',
        })

        setTimeout(() => {
          expect(socketBRecebeu).toBe(false)

          socketA.close()
          socketB.close()
          done()
        }, 300)
      }, 200)
    }

    socketA.on('connect', tentarFinalizar)
    socketB.on('connect', tentarFinalizar)
  })

  test('deve conseguir sair de uma sala', (done) => {
    const socket = Client(`http://localhost:${PORT}`, {
      auth: { token },
      transports: ['websocket'],
    })

    socket.on('connect', () => {
      socket.emit('sala:entrar', projetoId)
      socket.emit('sala:sair', projetoId)

      let recebeu = false
      socket.on('tarefa:criada', () => {
        recebeu = true
      })

      ioServer.to(`projeto:${projetoId}`).emit('tarefa:criada', {
        id: 'task-2',
        titulo: 'Nao deve chegar',
      })

      setTimeout(() => {
        expect(recebeu).toBe(false)
        socket.close()
        done()
      }, 300)
    })
  })
})
