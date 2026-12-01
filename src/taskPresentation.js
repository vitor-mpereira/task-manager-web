export const taskStatuses = {
  pending: { label: 'Pendente', plural: 'Pendentes' },
  in_progress: { label: 'Em andamento', plural: 'Em andamento' },
  completed: { label: 'Concluída', plural: 'Concluídas' }
}

export const timezone = 'America/Sao_Paulo'

export const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone })
export const shortDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })

const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'UTC' })
export const formatDay = date => longDate.format(new Date(date))
