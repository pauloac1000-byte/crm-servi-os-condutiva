import { useMemo, useState } from 'react'
import { Check, ChevronsUpDown, ListFilter, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'

export interface OpcaoFiltroMultipla {
  valor: string
  rotulo: string
}

interface FiltroMultiplaEscolhaProps {
  /** Rótulo acessível do filtro (ex.: "Status"). */
  rotulo: string
  opcoes: OpcaoFiltroMultipla[]
  /** Valores marcados. Vazio = sem filtro (mostra tudo). */
  selecionados: string[]
  onChange: (valores: string[]) => void
  /** Texto do trigger quando nada está marcado (padrão "Todos"). */
  rotuloVazio?: string
  /** Mostra busca interna (listas grandes: lead, contato, responsável, cliente). */
  comBusca?: boolean
  className?: string
  variant?: 'padrao' | 'compacto'
}

/**
 * Dropdown de seleção múltipla (Popover + Command, padrão shadcn):
 * - clicar numa opção marca/desmarca SEM fechar o dropdown;
 * - trigger mostra "Todos" (nada marcado), o nome da opção (uma) ou
 *   "N selecionados" (várias);
 * - item "Todos" desmarca tudo de uma vez;
 * - sem opção marcada a página não aplica filtro por esse campo.
 */
export function FiltroMultiplaEscolha({
  rotulo,
  opcoes,
  selecionados,
  onChange,
  rotuloVazio = 'Todos',
  comBusca = false,
  className,
  variant = 'padrao',
}: FiltroMultiplaEscolhaProps) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')

  const opcoesVisiveis = useMemo(() => {
    if (!busca.trim()) return opcoes
    const t = busca.toLowerCase()
    return opcoes.filter((o) => o.rotulo.toLowerCase().includes(t))
  }, [opcoes, busca])

  const qtd = selecionados.length
  const ativo = qtd > 0

  const textoTrigger = !ativo
    ? rotuloVazio
    : qtd === 1
      ? (opcoes.find((o) => o.valor === selecionados[0])?.rotulo ?? rotuloVazio)
      : `${qtd} selecionados`

  const toggle = (valor: string) => {
    if (selecionados.includes(valor)) {
      onChange(selecionados.filter((v) => v !== valor))
    } else {
      onChange([...selecionados, valor])
    }
  }

  const limpar = () => {
    onChange([])
    setBusca('')
  }

  return (
    <Popover
      open={aberto}
      onOpenChange={(o) => {
        setAberto(o)
        if (!o) setBusca('')
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-expanded={aberto}
          aria-label={`${rotulo}: ${ativo ? textoTrigger : rotuloVazio}`}
          title={`${rotulo}: ${ativo ? textoTrigger : rotuloVazio}`}
          className={cn(
            'justify-between font-normal text-xs',
            variant === 'compacto' ? 'h-10 w-full sm:w-auto sm:min-w-40' : 'w-full h-10',
            ativo && 'border-teal-300 bg-teal-50 text-teal-800 font-semibold',
            className,
          )}
        >
          <span className="flex items-center gap-1.5 truncate">
            <ListFilter
              className={cn('h-3.5 w-3.5 shrink-0', ativo ? 'text-teal-700' : 'text-slate-400')}
            />
            <span className="truncate">{textoTrigger}</span>
          </span>
          {ativo ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label={`Limpar filtro ${rotulo}`}
              className="ml-1 rounded p-0.5 text-teal-700 hover:bg-teal-100 shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                limpar()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation()
                  e.preventDefault()
                  limpar()
                }
              }}
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : (
            <ChevronsUpDown className="ml-1 h-4 w-4 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start" onClick={(e) => e.stopPropagation()}>
        <Command>
          {comBusca && (
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder={`Buscar em ${rotulo.toLowerCase()}…`}
                aria-label={`Buscar em ${rotulo.toLowerCase()}`}
                className="w-full border-b border-slate-100 bg-transparent py-2.5 pl-8 pr-3 text-xs text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
          )}
          <CommandList className="max-h-60 overflow-y-auto">
            <CommandEmpty className="py-4 text-center text-xs text-slate-400">
              Nenhuma opção encontrada.
            </CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__todos__"
                onSelect={() => {
                  onChange([])
                  setBusca('')
                }}
                className={cn(
                  'text-xs font-semibold',
                  !ativo ? 'bg-teal-50 text-teal-800' : 'text-slate-600',
                )}
              >
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border',
                    !ativo ? 'border-teal-700 bg-teal-700' : 'border-slate-300 bg-white',
                  )}
                >
                  <Check
                    className={cn('h-2.5 w-2.5', !ativo ? 'opacity-100' : 'opacity-0')}
                    strokeWidth={3}
                  />
                </span>
                Todos
              </CommandItem>
              {opcoesVisiveis.map((op) => {
                const marcado = selecionados.includes(op.valor)
                return (
                  <CommandItem
                    key={op.valor}
                    value={op.rotulo}
                    onSelect={() => toggle(op.valor)}
                    className={cn(
                      'text-xs',
                      marcado ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-600',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border',
                        marcado ? 'border-teal-700 bg-teal-700' : 'border-slate-300 bg-white',
                      )}
                    >
                      <Check
                        className={cn('h-2.5 w-2.5', marcado ? 'opacity-100' : 'opacity-0')}
                        strokeWidth={3}
                      />
                    </span>
                    <span className="truncate">{op.rotulo}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
          {ativo && (
            <div className="border-t border-slate-100 p-1.5">
              <button
                type="button"
                className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-50"
                onClick={limpar}
              >
                Limpar seleção ({qtd})
              </button>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** true quando o valor do registro está dentro do conjunto marcado (vazio = sem filtro). */
export function valorDentroDoFiltro(selecionados: string[], valor: string): boolean {
  return selecionados.length === 0 || selecionados.includes(valor)
}

/** Rótulo do filtro ativo para PDF/CSV: "atrasada, concluída" ou vazio. */
export function rotulosSelecionados(opcoes: OpcaoFiltroMultipla[], selecionados: string[]): string {
  return selecionados.map((v) => opcoes.find((o) => o.valor === v)?.rotulo ?? v).join(', ')
}
