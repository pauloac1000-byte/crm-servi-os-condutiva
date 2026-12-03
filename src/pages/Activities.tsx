import { useState, useEffect, useMemo, useCallback } from 'react'
import { getActivities, toggleActivityStatus, deleteActivity } from '@/services/activities'
import { useAuth } from '@/hooks/use-auth'
import { getContacts } from '@/services/contacts'
import { getDeals } from '@/services/deals'
import { Activity, Contact, Deal } from '@/types/crm'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Plus,
  CheckCircle2,
  Trash2,
  Edit2,
  Phone,
  Mail,
  Users,
  Clock,
  Briefcase,
} from 'lucide-react'
import { ActivityModal } from '@/components/ActivityModal'
import {
  CLASSE_STATUS_ATIVIDADE,
  ROTULO_STATUS_ATIVIDADE,
  isStatusEncerrado,
  type StatusAtividade,
} from '@/lib/activity-status'
import { BotaoExportarPdf } from '@/components/BotaoExportarPdf'
import { gerarPdfPadrao, type PdfSessao } from '@/lib/pdf-generico'
import { useRealtime } from '@/hooks/use-realtime'
import { FiltrosAtividades } from '@/components/FiltrosAtividades'
import { compararTexto } from '@/lib/ordenacao-alfabetica'
import { toast } from 'sonner'

export default function Activities() {
  const { isAdmin } = useAuth()
  const [activities, setActivities] = useState<Activity[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [deals, setDeals] = useState<Deal[]>([])
  const [activityModalOpen, setActivityModalOpen] = useState(false)
  const [activityToEdit, setActivityToEdit] = useState<Activity | null>(null)

  // Filtros client-side (barra acima da lista), aplicados dentro da aba ativa.
  const [statusFiltro, setStatusFiltro] = useState('todos')
  const [leadFiltro, setLeadFiltro] = useState('todos')
  const [contatoFiltro, setContatoFiltro] = useState('todos')
  const [prazoDe, setPrazoDe] = useState('')
  const [prazoAte, setPrazoAte] = useState('')

  const filtrosAtivos =
    statusFiltro !== 'todos' ||
    leadFiltro !== 'todos' ||
    contatoFiltro !== 'todos' ||
    prazoDe !== '' ||
    prazoAte !== ''

  const limparFiltros = () => {
    setStatusFiltro('todos')
    setLeadFiltro('todos')
    setContatoFiltro('todos')
    setPrazoDe('')
    setPrazoAte('')
  }

  const loadData = async () => {
    try {
      const [a, c, d] = await Promise.all([getActivities(), getContacts(), getDeals()])
      setActivities(a)
      setContacts(c)
      setDeals(d)
    } catch {
      /* intentionally ignored */
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('activities', () => loadData())

  const handleToggle = async (id: string, currentStatus: StatusAtividade) => {
    try {
      await toggleActivityStatus(id, currentStatus)
      toast.success('Status da atividade alterado!')
      loadData()
    } catch (_) {
      toast.error('Erro ao alterar status.')
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta atividade?')) {
      try {
        await deleteActivity(id)
        toast.success('Atividade excluída!')
        loadData()
      } catch (_) {
        toast.error('Erro ao excluir atividade.')
      }
    }
  }

  const pending = activities.filter((a) => !isStatusEncerrado(a.status))
  const completed = activities.filter((a) => isStatusEncerrado(a.status))

  // Leads e contatos que têm pelo menos uma atividade vinculada (opções dos comboboxes).
  const leadsComAtividade = useMemo(
    () =>
      deals
        .filter((d) => activities.some((a) => a.deal === d.id))
        .sort((a, b) => compararTexto(a.empresa || a.title, b.empresa || b.title)),
    [deals, activities],
  )
  const contatosComAtividade = useMemo(
    () =>
      contacts
        .filter((c) => activities.some((a) => a.contact === c.id))
        .sort((a, b) => compararTexto(a.name, b.name)),
    [contacts, activities],
  )

  const nomeLead = useCallback(
    (id: string) => {
      const d = deals.find((x) => x.id === id)
      return d ? d.empresa || d.title : ''
    },
    [deals],
  )
  const nomeContato = useCallback(
    (id: string) => contacts.find((c) => c.id === id)?.name || '',
    [contacts],
  )

  const atendeFiltros = useCallback(
    (a: Activity) => {
      if (statusFiltro !== 'todos' && a.status !== statusFiltro) return false
      if (leadFiltro !== 'todos' && a.deal !== leadFiltro) return false
      if (contatoFiltro !== 'todos' && a.contact !== contatoFiltro) return false
      if ((prazoDe !== '' || prazoAte !== '') && !a.due_date) return false
      if (prazoDe !== '' && a.due_date! < prazoDe) return false
      if (prazoAte !== '' && a.due_date! > prazoAte) return false
      return true
    },
    [statusFiltro, leadFiltro, contatoFiltro, prazoDe, prazoAte],
  )

  const pendingFiltradas = useMemo(() => pending.filter(atendeFiltros), [pending, atendeFiltros])
  const completedFiltradas = useMemo(
    () => completed.filter(atendeFiltros),
    [completed, atendeFiltros],
  )

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'ligação':
        return <Phone className="h-4 w-4 text-blue-600" />
      case 'e-mail':
        return <Mail className="h-4 w-4 text-purple-600" />
      case 'reunião':
        return <Users className="h-4 w-4 text-teal-600" />
      default:
        return <Clock className="h-4 w-4 text-amber-600" />
    }
  }

  const renderActivityList = (list: Activity[]) => {
    if (list.length === 0) {
      return (
        <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80">
          Nenhuma atividade nesta categoria.
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {list.map((act) => (
          <div
            key={act.id}
            className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:border-slate-300"
          >
            <div className="flex items-start gap-3">
              <Button
                variant="ghost"
                size="sm"
                className={`mt-0.5 h-8 w-8 p-0 rounded-full shrink-0 ${
                  isStatusEncerrado(act.status)
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-slate-300 hover:text-teal-600'
                }`}
                onClick={() => handleToggle(act.id, act.status)}
              >
                <CheckCircle2 className="h-6 w-6" />
              </Button>

              <div>
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-lg bg-slate-100">{getTypeIcon(act.type)}</div>
                  <h4
                    className={`text-base font-bold ${act.status === 'concluída' ? 'line-through text-slate-400' : 'text-slate-900'}`}
                  >
                    {act.title}
                  </h4>
                  {act.status && CLASSE_STATUS_ATIVIDADE[act.status] && (
                    <span
                      className={`text-[10px] font-semibold rounded-full border px-2 py-0.5 ${CLASSE_STATUS_ATIVIDADE[act.status]}`}
                    >
                      {ROTULO_STATUS_ATIVIDADE[act.status]}
                    </span>
                  )}
                </div>

                {act.description && (
                  <p className="text-xs text-slate-500 mt-1">{act.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-2">
                  {act.expand?.contact && (
                    <span className="flex items-center gap-1 font-medium text-slate-600">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {act.expand.contact.name}
                    </span>
                  )}
                  {act.expand?.deal && (
                    <span className="flex items-center gap-1 font-medium text-slate-600">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {act.expand.deal.title}
                    </span>
                  )}
                  {act.due_date && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(act.due_date).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 self-end sm:self-center">
              {isAdmin && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-teal-700"
                    onClick={() => {
                      setActivityToEdit(act)
                      setActivityModalOpen(true)
                    }}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600"
                    onClick={() => handleDelete(act.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Atividades & Tarefas
          </h2>
          <p className="text-sm text-slate-500">
            Agendamentos, ligações e acompanhamento de clientes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BotaoExportarPdf
            aoGerar={async () => {
              const resumo: PdfSessao[] = [
                {
                  titulo: 'Resumo',
                  linhas: [
                    { header: 'Total de atividades', valor: String(activities.length) },
                    { header: 'Pendentes', valor: String(pending.length) },
                    { header: 'Concluídas', valor: String(completed.length) },
                  ],
                },
              ]
              const colunas = ['Atividade', 'Tipo', 'Contato', 'Negócio', 'Prazo', 'Status']
              const linhas = activities.map((a) => [
                a.title,
                a.type,
                a.expand?.contact?.name || '—',
                a.expand?.deal?.title || '—',
                a.due_date ? new Date(a.due_date).toLocaleDateString('pt-BR') : '—',
                a.status,
              ])
              await gerarPdfPadrao({
                titulo: 'Atividades & Tarefas',
                filtros: [],
                resumo,
                colunas,
                linhas,
                prefixoArquivo: 'atividades',
              })
            }}
          />
          <Button
            onClick={() => {
              setActivityToEdit(null)
              setActivityModalOpen(true)
            }}
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs h-10 shadow-md shadow-teal-700/20"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Nova Atividade
          </Button>
        </div>
      </div>

      <FiltrosAtividades
        statusFiltro={statusFiltro}
        onStatusChange={setStatusFiltro}
        leadFiltro={leadFiltro}
        onLeadChange={setLeadFiltro}
        contatoFiltro={contatoFiltro}
        onContatoChange={setContatoFiltro}
        prazoDe={prazoDe}
        onPrazoDeChange={setPrazoDe}
        prazoAte={prazoAte}
        onPrazoAteChange={setPrazoAte}
        leadsComAtividade={leadsComAtividade}
        contatosComAtividade={contatosComAtividade}
        nomeLead={nomeLead}
        nomeContato={nomeContato}
        limparFiltros={limparFiltros}
        filtrosAtivos={filtrosAtivos}
      />

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="bg-slate-200/80 p-1 rounded-xl mb-4">
          <TabsTrigger value="pending" className="rounded-lg text-xs font-bold px-4">
            Pendentes ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="rounded-lg text-xs font-bold px-4">
            Concluídas ({completed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">{renderActivityList(pendingFiltradas)}</TabsContent>
        <TabsContent value="completed">{renderActivityList(completedFiltradas)}</TabsContent>
      </Tabs>

      <ActivityModal
        open={activityModalOpen}
        onOpenChange={setActivityModalOpen}
        contacts={contacts}
        deals={deals}
        activityToEdit={activityToEdit}
        onSuccess={loadData}
      />
    </div>
  )
}
