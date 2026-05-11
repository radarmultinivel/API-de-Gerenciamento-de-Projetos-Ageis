import express from 'express'
import cors from 'cors'
import taskRoutes from './routes/taskRoutes'

const app = express()

app.use(cors())
app.use(express.json())

app.use('/api', taskRoutes)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

export default app
