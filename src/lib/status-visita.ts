// Status das visitas comerciais (coleção visitas_comerciais, campo select "status").
// Rótulos e classes de badge no mesmo padrão visual das atividades
// (src/lib/activity-status.ts): no prazo teal, atrasada vermelho,
// pendente âmbar, concluída verde, cancelada cinza.
// Não altera nada do comportamento das atividades.

import type { StatusVisita } from '@/types/crm'

export const STATUS_VISITA: StatusVisita[] = [
  'pendente',
  'no prazo',
  'atrasada',
  'concluída',
  'cancelada',
]

export const ROTULO_STATUS_VISITA: Record<StatusVisita, string> = {
  pendente: 'Pendente',
  'no prazo': 'No prazo',
  atrasada: 'Atrasada',
  concluída: 'Concluída',
  cancelada: 'Cancelada',
}

export const CLASSE_STATUS_VISITA: Record<StatusVisita, string> = {
  pendente: 'bg-amber-50 text-amber-700 border-amber-200',
  'no prazo': 'bg-teal-50 text-teal-700 border-teal-200',
  atrasada: 'bg-rose-50 text-rose-700 border-rose-200',
  concluída: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelada: 'bg-slate-100 text-slate-600 border-slate-200',
}

// Visitas antigas sem status gravado são exibidas (e filtradas) como pendente.
export const statusVisita = (v: { status?: StatusVisita }): StatusVisita =>
  v.status && STATUS_VISITA.includes(v.status) ? v.status : 'pendente'
