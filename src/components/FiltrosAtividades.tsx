import { useEffect, useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  FiltroMultiplaEscolha,
  rotulosSelecionados,
  type OpcaoFiltroMultipla,
} from '@/components/FiltroMultiplaEscolha'
import { ROTULO_STATUS_ATIVIDADE, STATUS_ATIVIDADE } from '@/lib/activity-status'
import { Contact, Deal } from '@/types/crm'

// Barra de filtros da tela Atividades & Tarefas, no mesmo padrão visual das
// telas de Visitas Comerciais e Ordens de Serviço (dropdowns com busca,
// período de datas e botão "Limpar filtros"). Aplicação client-side.
// Status, Lead e Contato aceitam seleção múltipla; vazio = sem filtro.
interface FiltrosAtividadesProps {
  statusSelecionados: string[]
  onStatusChange: (v: string[]) => void
  leadSelecionados: string[]
  onLeadChange: (v: string[]) => void
  contatoSelecionados: string[]
  onContatoChange: (v: string[]) => void
  prazoDe: string
  onPrazoDeChange: (v: string) => void
  prazoAte: string
  onPrazoAteChange: (v: string) => void
  leadsComAtividade: Deal[]
  contatosComAtividade: Contact[]
  limparFiltros: () => void
  filtrosAtivos: boolean
  /** Devolve os filtros ativos formatados para o cabeçalho do PDF. */
  onFiltrosPdfChange?: (filtros: string[]) => void
}

export function FiltrosAtividades({
  statusSelecionados,
  onStatusChange,
  leadSelecionados,
  onLeadChange,
  contatoSelecionados,
  onContatoChange,
  prazoDe,
  onPrazoDeChange,
  prazoAte,
  onPrazoAteChange,
  leadsComAtividade,
  contatosComAtividade,
  limparFiltros,
  filtrosAtivos,
  onFiltrosPdfChange,
}: FiltrosAtividadesProps) {
  const opcoesStatus = useMemo<OpcaoFiltroMultipla[]>(
    () => STATUS_ATIVIDADE.map((s) => ({ valor: s, rotulo: ROTULO_STATUS_ATIVIDADE[s] })),
    [],
  )
  const opcoesLead = useMemo<OpcaoFiltroMultipla[]>(
    () =>
      leadsComAtividade.map((d) => ({
        valor: d.id,
        rotulo: d.empresa || d.title,
      })),
    [leadsComAtividade],
  )
  const opcoesContato = useMemo<OpcaoFiltroMultipla[]>(
    () => contatosComAtividade.map((c) => ({ valor: c.id, rotulo: c.name })),
    [contatosComAtividade],
  )

  // Rótulos dos filtros ativos (usados no PDF)
  const filtroStatusPdf = rotulosSelecionados(opcoesStatus, statusSelecionados)
  const filtroLeadPdf = rotulosSelecionados(opcoesLead, leadSelecionados)
  const filtroContatoPdf = rotulosSelecionados(opcoesContato, contatoSelecionados)
  const filtrosPdf = useMemo(
    () =>
      [
        filtroStatusPdf ? `Status: ${filtroStatusPdf}` : '',
        filtroLeadPdf ? `Lead: ${filtroLeadPdf}` : '',
        filtroContatoPdf ? `Contato: ${filtroContatoPdf}` : '',
        prazoDe ? `Prazo de: ${prazoDe}` : '',
        prazoAte ? `Prazo até: ${prazoAte}` : '',
      ].filter(Boolean),
    [filtroStatusPdf, filtroLeadPdf, filtroContatoPdf, prazoDe, prazoAte],
  )

  useEffect(() => {
    onFiltrosPdfChange?.(filtrosPdf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtrosPdf])

  return (
    <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
      <div className="space-y-1.5">
        <Label htmlFor="f_status" className="text-slate-700 font-semibold text-xs">
          Status
        </Label>
        <FiltroMultiplaEscolha
          rotulo="Status"
          opcoes={opcoesStatus}
          selecionados={statusSelecionados}
          onChange={onStatusChange}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_lead" className="text-slate-700 font-semibold text-xs">
          Lead
        </Label>
        <FiltroMultiplaEscolha
          rotulo="Lead"
          opcoes={opcoesLead}
          selecionados={leadSelecionados}
          onChange={onLeadChange}
          rotuloVazio="Todos os leads"
          comBusca
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_contato" className="text-slate-700 font-semibold text-xs">
          Contato
        </Label>
        <FiltroMultiplaEscolha
          rotulo="Contato"
          opcoes={opcoesContato}
          selecionados={contatoSelecionados}
          onChange={onContatoChange}
          rotuloVazio="Todos os contatos"
          comBusca
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_prazo_de" className="text-slate-700 font-semibold text-xs">
          Prazo — de
        </Label>
        <Input
          id="f_prazo_de"
          type="date"
          value={prazoDe}
          onChange={(e) => onPrazoDeChange(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_prazo_ate" className="text-slate-700 font-semibold text-xs">
          até
        </Label>
        <Input
          id="f_prazo_ate"
          type="date"
          value={prazoAte}
          onChange={(e) => onPrazoAteChange(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-slate-700 font-semibold text-xs opacity-0 select-none">Ações</Label>
        <Button
          variant="outline"
          onClick={limparFiltros}
          disabled={!filtrosAtivos}
          className="w-full h-10 font-semibold text-xs"
        >
          Limpar filtros
        </Button>
      </div>
    </div>
  )
}
