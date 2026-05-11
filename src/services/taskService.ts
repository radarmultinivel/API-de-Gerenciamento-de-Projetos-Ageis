import { PrismaClient } from '@prisma/client'
import { CriarTarefaInput, AtualizarTarefaInput } from '../types'

const prisma = new PrismaClient()

export class TaskService {
  async listarPorProjeto(projetoId: string) {
    return prisma.tarefa.findMany({
      where: { projetoId },
      orderBy: [{ status: 'asc' }, { ordem: 'asc' }],
      include: { responsavel: { select: { id: true, nome: true, email: true } } },
    })
  }

  async criar(data: CriarTarefaInput) {
    const total = await prisma.tarefa.count({
      where: { projetoId: data.projetoId, status: data.status || 'TODO' },
    })

    return prisma.tarefa.create({
      data: {
        titulo: data.titulo,
        descricao: data.descricao,
        status: data.status || 'TODO',
        ordem: total,
        projetoId: data.projetoId,
        responsavelId: data.responsavelId,
      },
      include: { responsavel: { select: { id: true, nome: true, email: true } } },
    })
  }

  async buscarPorId(id: string) {
    return prisma.tarefa.findUnique({
      where: { id },
      include: { responsavel: { select: { id: true, nome: true, email: true } } },
    })
  }

  async atualizar(id: string, data: AtualizarTarefaInput) {
    const existente = await prisma.tarefa.findUnique({ where: { id } })
    if (!existente) return null

    if (data.status && data.status !== existente.status) {
      const total = await prisma.tarefa.count({
        where: { projetoId: existente.projetoId, status: data.status },
      })
      data.ordem = total
    }

    return prisma.tarefa.update({
      where: { id },
      data,
      include: { responsavel: { select: { id: true, nome: true, email: true } } },
    })
  }

  async mover(id: string, novoStatus: string, novaOrdem: number) {
    const tarefa = await prisma.tarefa.findUnique({ where: { id } })
    if (!tarefa) return null

    return prisma.$transaction(async (tx) => {
      const colunaAtual = await tx.tarefa.findMany({
        where: { projetoId: tarefa.projetoId, status: tarefa.status },
        orderBy: { ordem: 'asc' },
      })

      for (const t of colunaAtual.filter((t) => t.id !== id)) {
        const idx = colunaAtual.findIndex((ct) => ct.id === t.id)
        if (t.ordem !== idx) {
          await tx.tarefa.update({
            where: { id: t.id },
            data: { ordem: idx },
          })
        }
      }

      if (novoStatus !== tarefa.status) {
        const colunaDestino = await tx.tarefa.findMany({
          where: { projetoId: tarefa.projetoId, status: novoStatus },
          orderBy: { ordem: 'asc' },
        })

        for (const t of colunaDestino) {
          const idx = colunaDestino.findIndex((ct) => ct.id === t.id)
          const nova = idx >= novaOrdem ? idx + 1 : idx
          if (t.ordem !== nova) {
            await tx.tarefa.update({
              where: { id: t.id },
              data: { ordem: nova },
            })
          }
        }
      }

      return tx.tarefa.update({
        where: { id },
        data: {
          status: novoStatus,
          ordem: novaOrdem,
        },
        include: { responsavel: { select: { id: true, nome: true, email: true } } },
      })
    })
  }

  async deletar(id: string) {
    const tarefa = await prisma.tarefa.findUnique({ where: { id } })
    if (!tarefa) return null

    await prisma.tarefa.delete({ where: { id } })

    const restantes = await prisma.tarefa.findMany({
      where: { projetoId: tarefa.projetoId, status: tarefa.status },
      orderBy: { ordem: 'asc' },
    })

    for (let i = 0; i < restantes.length; i++) {
      if (restantes[i].ordem !== i) {
        await prisma.tarefa.update({
          where: { id: restantes[i].id },
          data: { ordem: i },
        })
      }
    }

    return tarefa
  }
}
