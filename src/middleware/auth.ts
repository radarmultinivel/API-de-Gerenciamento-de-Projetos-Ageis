import { Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { AuthRequest, UsuarioPayload } from '../types'

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ erro: 'Token nao fornecido' })
    return
  }

  const token = header.split(' ')[1]

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as UsuarioPayload
    req.usuario = decoded
    next()
  } catch {
    res.status(401).json({ erro: 'Token invalido ou expirado' })
  }
}

export function gerarToken(payload: UsuarioPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '7d' })
}
