// Status das atividades (coleção activities, campo select "status").
// "pendente" e "concluída" são os valores originais; os demais foram adicionados depois.

export type StatusAtividade =
  | 'pendente'
  | 'no prazo'
  | 'atrasada'
  | 'realizada'
  | 'concluída'
  | 'cancelada'

export const STATUS_ATIVIDADE: StatusAtividade[] = [
  'pendente',
  'no prazo',
  'atrasada',
  'realizada',
  'concluída',
  'cancelada',
]

export const ROTULO_STATUS_ATIVIDADE: Record<StatusAtividade, string> = {
  pendente: 'Pendente',
  'no prazo': 'No prazo',
  atrasada: 'Atrasada',
  realizada: 'Realizada',
  concluída: 'Concluída',
  cancelada: 'Cancelada',
}

export const CLASSE_STATUS_ATIVIDADE: Record<StatusAtividade, string> = {
  pendente: 'bg-amber-50 text-amber-700 border-amber-200',
  'no prazo': 'bg-teal-50 text-teal-700 border-teal-200',
  atrasada: 'bg-rose-50 text-rose-700 border-rose-200',
  realizada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  concluída: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelada: 'bg-slate-100 text-slate-600 border-slate-200',
}

// Status que vão para a aba "Concluídas" (encerradas).
export const isStatusEncerrado = (status: StatusAtividade): boolean =>
  status === 'concluída' || status === 'realizada' || status === 'cancelada'

// Círculo de check: encerrada volta para "pendente"; aberta vai para "concluída".
export const proximoStatusAoAlternar = (status: StatusAtividade): StatusAtividade =>
  isStatusEncerrado(status) ? 'pendente' : 'concluída'
