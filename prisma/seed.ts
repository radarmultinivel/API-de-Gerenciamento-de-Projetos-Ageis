import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const senha = await bcrypt.hash('123456', 10)

  const usuario = await prisma.usuario.upsert({
    where: { email: 'admin@agile.com' },
    update: {},
    create: {
      nome: 'Admin',
      email: 'admin@agile.com',
      senha,
    },
  })

  const projeto = await prisma.projeto.upsert({
    where: { id: 'projeto-exemplo' },
    update: {},
    create: {
      id: 'projeto-exemplo',
      nome: 'Sprint Atual',
      descricao: 'Projeto exemplo para testes',
      donoId: usuario.id,
    },
  })

  const tarefas = [
    { titulo: 'Configurar CI/CD', status: 'TODO', ordem: 0 },
    { titulo: 'Implementar autenticacao', status: 'TODO', ordem: 1 },
    { titulo: 'Criar tela de login', status: 'DOING', ordem: 0 },
    { titulo: 'Definir arquitetura', status: 'DONE', ordem: 0 },
    { titulo: 'Configurar banco de dados', status: 'DONE', ordem: 1 },
  ]

  for (const t of tarefas) {
    await prisma.tarefa.create({
      data: {
        titulo: t.titulo,
        status: t.status,
        ordem: t.ordem,
        projetoId: projeto.id,
        responsavelId: usuario.id,
      },
    })
  }

  console.log('Seed concluido com sucesso!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
