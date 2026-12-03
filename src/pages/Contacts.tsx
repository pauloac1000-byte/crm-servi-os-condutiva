import { useState, useEffect, useMemo } from 'react'
import { getContacts, deleteContact } from '@/services/contacts'
import { useAuth } from '@/hooks/use-auth'
import { Contact } from '@/types/crm'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  FiltroMultiplaEscolha,
  rotulosSelecionados,
  valorDentroDoFiltro,
} from '@/components/FiltroMultiplaEscolha'
import { Badge } from '@/components/ui/badge'
import {
  ColumnFilter,
  COLUNAS_FILTRAVEIS_CONTATOS,
  getValoresColuna,
  type ColunaFiltravelId,
  type FiltroColuna,
} from '@/components/ColumnFilter'
import { Search, Plus, Trash2, Edit2, Mail, Phone, Building, MapPin, X } from 'lucide-react'
import { ContactModal } from '@/components/ContactModal'
import { BotaoExportarPdf } from '@/components/BotaoExportarPdf'
import { gerarPdfPadrao, type PdfSessao } from '@/lib/pdf-generico'
import { ContactDetailDrawer } from '@/components/ContactDetailDrawer'
import { useRealtime } from '@/hooks/use-realtime'
import { compararTexto } from '@/lib/ordenacao-alfabetica'
import { toast } from 'sonner'

export default function Contacts() {
  const { isAdmin } = useAuth()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const [statusSelecionados, setStatusSelecionados] = useState<string[]>([])
  const [contactModalOpen, setContactModalOpen] = useState(false)
  const [contactToEdit, setContactToEdit] = useState<Contact | null>(null)
  const [selectedContactDetail, setSelectedContactDetail] = useState<Contact | null>(null)
  const [filtrosColuna, setFiltrosColuna] = useState<FiltroColuna[]>(
    COLUNAS_FILTRAVEIS_CONTATOS.map((c) => ({ id: c.id, valores: [] })),
  )

  const loadData = async () => {
    try {
      const data = await getContacts()
      setContacts(data)
    } catch {
      /* intentionally ignored */
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('contacts', () => loadData())

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm('Tem certeza que deseja excluir este contato?')) {
      try {
        await deleteContact(id)
        toast.success('Contato excluído com sucesso!')
        loadData()
      } catch (_) {
        toast.error('Erro ao excluir contato.')
      }
    }
  }

  // Filtro por coluna (seleção múltipla): coluna sem seleção = sem filtro
  const OPCOES_STATUS_CONTATO = [
    { valor: 'lead', rotulo: 'Lead' },
    { valor: 'prospect', rotulo: 'Prospect' },
    { valor: 'cliente', rotulo: 'Cliente' },
    { valor: 'inativo', rotulo: 'Inativo' },
  ]

  const valorColuna = (contato: Contact, id: ColunaFiltravelId): string => {
    switch (id) {
      case 'nome':
        return contato.name
      case 'empresa':
        return contato.company || 'N/A'
      case 'cargo':
        return contato.role || 'N/A'
      case 'email':
        return contato.email || 'N/A'
      case 'telefone':
        return contato.phone || 'N/A'
      case 'status':
        return contato.status
      default:
        return ''
    }
  }

  const filteredContacts = contacts.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.company || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.cidade || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.estado || '').toLowerCase().includes(search.toLowerCase())

    const matchesStatus = valorDentroDoFiltro(statusSelecionados, c.status)

    const matchesColunas = filtrosColuna.every((f) => {
      if (f.valores.length === 0) return true
      return f.valores.includes(valorColuna(c, f.id))
    })

    return matchesSearch && matchesStatus && matchesColunas
  })
  // Ordem inicial: nome de A a Z (sem acentos e maiúsculas)
  filteredContacts.sort((a, b) => compararTexto(a.name, b.name))

  const limparFiltros = () => {
    setSearch('')
    setStatusSelecionados([])
    setFiltrosColuna((atual) => atual.map((f) => ({ ...f, valores: [] })))
  }
  const temFiltroAtivo =
    search !== '' ||
    statusSelecionados.length > 0 ||
    filtrosColuna.some((f) => f.valores.length > 0)

  const statusColors: Record<string, string> = {
    cliente: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    prospect: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    lead: 'bg-amber-50 text-amber-700 border-amber-200',
    inativo: 'bg-slate-100 text-slate-600 border-slate-200',
  }

  // ── Exportação PDF: filtros ativos + resumo (total e status) ──────────────
  const filtrosAtivos = useMemo(() => {
    const parts: string[] = []
    if (search) parts.push(`Busca: "${search}"`)
    if (statusSelecionados.length > 0)
      parts.push(`Status: ${rotulosSelecionados(OPCOES_STATUS_CONTATO, statusSelecionados)}`)
    for (const f of filtrosColuna) {
      if (f.valores.length > 0) {
        const rotulo = COLUNAS_FILTRAVEIS_CONTATOS.find((c) => c.id === f.id)?.rotulo ?? f.id
        parts.push(`${rotulo}: ${f.valores.join(', ')}`)
      }
    }
    return parts
  }, [search, statusSelecionados, filtrosColuna])

  const handleExportarPdf = async () => {
    const porStatus: Record<string, number> = {}
    for (const c of filteredContacts) porStatus[c.status] = (porStatus[c.status] || 0) + 1
    const resumo: PdfSessao[] = [
      {
        titulo: 'Resumo',
        linhas: [
          { header: 'Total de contatos', valor: String(filteredContacts.length) },
          { header: 'Clientes', valor: String(porStatus['cliente'] ?? 0) },
          { header: 'Prospects', valor: String(porStatus['prospect'] ?? 0) },
          { header: 'Leads', valor: String(porStatus['lead'] ?? 0) },
          { header: 'Inativos', valor: String(porStatus['inativo'] ?? 0) },
        ],
      },
    ]

    const colunas = ['Nome', 'Empresa / Cargo', 'E-mail', 'Telefone', 'Status']
    const linhas = filteredContacts.map((c) => [
      c.name,
      [c.company, c.role].filter(Boolean).join(' — ') || '—',
      c.email || '—',
      c.phone || '—',
      c.status || '—',
    ])

    await gerarPdfPadrao({
      titulo: 'Gestão de Contatos',
      filtros: filtrosAtivos,
      resumo,
      colunas,
      linhas,
      prefixoArquivo: 'contatos',
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Gestão de Contatos</h2>
          <p className="text-sm text-slate-500">Base centralizada de clientes e prospectos</p>
        </div>
        <div className="flex items-center gap-2">
          <BotaoExportarPdf aoGerar={handleExportarPdf} />
          <Button
            onClick={() => {
              setContactToEdit(null)
              setContactModalOpen(true)
            }}
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs h-10 shadow-md shadow-teal-700/20"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Novo Contato
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar por nome, e-mail ou empresa..."
            className="pl-9 bg-slate-50 border-slate-200"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <FiltroMultiplaEscolha
          rotulo="Status do CRM"
          opcoes={OPCOES_STATUS_CONTATO}
          selecionados={statusSelecionados}
          onChange={setStatusSelecionados}
          rotuloVazio="Todos os status"
          className="w-full sm:w-44"
        />
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-slate-500">
          Exibindo <span className="font-bold text-slate-900">{filteredContacts.length}</span> de{' '}
          {contacts.length} {contacts.length === 1 ? 'contato' : 'contatos'}
        </p>
        {temFiltroAtivo && (
          <Button
            variant="outline"
            onClick={limparFiltros}
            className="font-semibold text-xs h-9 text-slate-600 hover:text-teal-700"
          >
            <X className="mr-1.5 h-4 w-4" /> Limpar filtros
          </Button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span>Nome</span>
                    <ColumnFilter
                      coluna="Nome"
                      valores={getValoresColuna(contacts, valorColuna, 'nome')}
                      selecionados={filtrosColuna.find((f) => f.id === 'nome')?.valores ?? []}
                      onChange={(valores) =>
                        setFiltrosColuna((atual) =>
                          atual.map((f) => (f.id === 'nome' ? { ...f, valores } : f)),
                        )
                      }
                    />
                  </div>
                </th>
                <th className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span>Empresa / Cargo</span>
                    <ColumnFilter
                      coluna="Empresa"
                      valores={getValoresColuna(contacts, valorColuna, 'empresa')}
                      selecionados={filtrosColuna.find((f) => f.id === 'empresa')?.valores ?? []}
                      onChange={(valores) =>
                        setFiltrosColuna((atual) =>
                          atual.map((f) => (f.id === 'empresa' ? { ...f, valores } : f)),
                        )
                      }
                    />
                  </div>
                </th>
                <th className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span>Contato</span>
                    <ColumnFilter
                      coluna="E-mail"
                      valores={getValoresColuna(contacts, valorColuna, 'email')}
                      selecionados={filtrosColuna.find((f) => f.id === 'email')?.valores ?? []}
                      onChange={(valores) =>
                        setFiltrosColuna((atual) =>
                          atual.map((f) => (f.id === 'email' ? { ...f, valores } : f)),
                        )
                      }
                    />
                    <ColumnFilter
                      coluna="Telefone"
                      valores={getValoresColuna(contacts, valorColuna, 'telefone')}
                      selecionados={filtrosColuna.find((f) => f.id === 'telefone')?.valores ?? []}
                      onChange={(valores) =>
                        setFiltrosColuna((atual) =>
                          atual.map((f) => (f.id === 'telefone' ? { ...f, valores } : f)),
                        )
                      }
                    />
                  </div>
                </th>
                <th className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span>Status</span>
                    <ColumnFilter
                      coluna="Status"
                      valores={getValoresColuna(contacts, valorColuna, 'status')}
                      selecionados={filtrosColuna.find((f) => f.id === 'status')?.valores ?? []}
                      onChange={(valores) =>
                        setFiltrosColuna((atual) =>
                          atual.map((f) => (f.id === 'status' ? { ...f, valores } : f)),
                        )
                      }
                    />
                  </div>
                </th>
                <th className="p-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 text-sm">
                    Nenhum contato encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    onClick={() => setSelectedContactDetail(contact)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <td className="p-4 font-bold text-slate-900">{contact.name}</td>
                    <td className="p-4 text-xs text-slate-600">
                      <div className="font-semibold text-slate-800">{contact.company || '—'}</div>
                      {(contact.cidade || contact.estado) && (
                        <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>
                            {[contact.cidade, contact.estado].filter(Boolean).join(' - ')}
                          </span>
                        </div>
                      )}
                      {contact.role && <div className="text-slate-400 mt-0.5">{contact.role}</div>}
                    </td>
                    <td className="p-4 text-xs space-y-1">
                      {contact.email && (
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <span>{contact.email}</span>
                        </div>
                      )}
                      {contact.phone && (
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{contact.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <Badge variant="outline" className={statusColors[contact.status] || ''}>
                        {contact.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-1">
                      {isAdmin && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-slate-400 hover:text-teal-700"
                            onClick={(e) => {
                              e.stopPropagation()
                              setContactToEdit(contact)
                              setContactModalOpen(true)
                            }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600"
                            onClick={(e) => handleDelete(contact.id, e)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ContactModal
        open={contactModalOpen}
        onOpenChange={setContactModalOpen}
        contactToEdit={contactToEdit}
        onSuccess={loadData}
      />

      <ContactDetailDrawer
        contact={selectedContactDetail}
        open={!!selectedContactDetail}
        onClose={() => setSelectedContactDetail(null)}
        onUpdated={loadData}
      />
    </div>
  )
}
