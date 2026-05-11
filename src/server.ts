import http from 'http'
import app from './app'
import { env } from './config/env'
import { setupWebSocket } from './websocket/handler'

const server = http.createServer(app)

setupWebSocket(server)

server.listen(env.PORT, () => {
  console.log(`[Server] Real-Time Agile Engine rodando na porta ${env.PORT}`)
  console.log(`[Server] Health check: http://localhost:${env.PORT}/health`)
  console.log(`[Server] WebSocket pronto para conexoes`)
})
