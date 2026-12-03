import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Check, ChevronsUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  ROTULO_STATUS_ATIVIDADE,
  STATUS_ATIVIDADE,
  type StatusAtividade,
} from '@/lib/activity-status'
import { Contact, Deal } from '@/types/crm'

// Barra de filtros da tela Atividades & Tarefas, no mesmo padrão visual das
// telas de Visitas Comerciais e Ordens de Serviço (dropdowns com busca,
// período de datas e botão "Limpar filtros"). Aplicação client-side.
interface FiltrosAtividadesProps {
  statusFiltro: string
  onStatusChange: (v: string) => void
  leadFiltro: string
  onLeadChange: (v: string) => void
  contatoFiltro: string
  onContatoChange: (v: string) => void
  prazoDe: string
  onPrazoDeChange: (v: string) => void
  prazoAte: string
  onPrazoAteChange: (v: string) => void
  leadsComAtividade: Deal[]
  contatosComAtividade: Contact[]
  nomeLead: (id: string) => string
  nomeContato: (id: string) => string
  limparFiltros: () => void
  filtrosAtivos: boolean
}

export function FiltrosAtividades({
  statusFiltro,
  onStatusChange,
  leadFiltro,
  onLeadChange,
  contatoFiltro,
  onContatoChange,
  prazoDe,
  onPrazoDeChange,
  prazoAte,
  onPrazoAteChange,
  leadsComAtividade,
  contatosComAtividade,
  nomeLead,
  nomeContato,
  limparFiltros,
  filtrosAtivos,
}: FiltrosAtividadesProps) {
  const [leadComboAberto, setLeadComboAberto] = useState(false)
  const [contatoComboAberto, setContatoComboAberto] = useState(false)

  const rotuloLead =
    leadFiltro !== 'todos' ? nomeLead(leadFiltro) || 'Lead selecionado' : 'Todos os leads'
  const rotuloContato =
    contatoFiltro !== 'todos'
      ? nomeContato(contatoFiltro) || 'Contato selecionado'
      : 'Todos os contatos'

  return (
    <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
      <div className="space-y-1.5">
        <Label htmlFor="f_status" className="text-slate-700 font-semibold text-xs">
          Status
        </Label>
        <Select value={statusFiltro} onValueChange={onStatusChange}>
          <SelectTrigger id="f_status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            {STATUS_ATIVIDADE.map((s) => (
              <SelectItem key={s} value={s}>
                {ROTULO_STATUS_ATIVIDADE[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_lead" className="text-slate-700 font-semibold text-xs">
          Lead
        </Label>
        <Popover open={leadComboAberto} onOpenChange={setLeadComboAberto}>
          <PopoverTrigger asChild>
            <Button
              id="f_lead"
              variant="outline"
              role="combobox"
              aria-expanded={leadComboAberto}
              className="w-full justify-between font-normal h-10"
            >
              <span className="truncate">{rotuloLead}</span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar lead…" />
              <CommandList>
                <CommandEmpty>Nenhum lead encontrado.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="todos"
                    onSelect={() => {
                      onLeadChange('todos')
                      setLeadComboAberto(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        leadFiltro === 'todos' ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    Todos os leads
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading="Leads com atividade">
                  {leadsComAtividade.map((d) => (
                    <CommandItem
                      key={d.id}
                      value={d.empresa || d.title}
                      onSelect={() => {
                        onLeadChange(d.id)
                        setLeadComboAberto(false)
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          leadFiltro === d.id ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="truncate">{d.empresa || d.title}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="f_contato" className="text-slate-700 font-semibold text-xs">
          Contato
        </Label>
        <Popover open={contatoComboAberto} onOpenChange={setContatoComboAberto}>
          <PopoverTrigger asChild>
            <Button
              id="f_contato"
              variant="outline"
              role="combobox"
              aria-expanded={contatoComboAberto}
              className="w-full justify-between font-normal h-10"
            >
              <span className="truncate">{rotuloContato}</span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar contato…" />
              <CommandList>
                <CommandEmpty>Nenhum contato encontrado.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="todos"
                    onSelect={() => {
                      onContatoChange('todos')
                      setContatoComboAberto(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        contatoFiltro === 'todos' ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    Todos os contatos
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading="Contatos com atividade">
                  {contatosComAtividade.map((c) => (
                    <CommandItem
                      key={c.id}
                      value={c.name}
                      onSelect={() => {
                        onContatoChange(c.id)
                        setContatoComboAberto(false)
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          contatoFiltro === c.id ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="truncate">{c.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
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
