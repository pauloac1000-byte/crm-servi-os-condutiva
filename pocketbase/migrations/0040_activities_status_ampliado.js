/// <reference path="../pb_data/types.d.ts" />
// 0040 — amplia o select "status" da coleção activities.
// Valores: pendente | no prazo | atrasada | realizada | concluída | cancelada.
// "pendente" e "concluída" são mantidos: os registros atuais continuam válidos.
// Sem backfill. O campo existente é alterado in place (sem remover/recriar,
// para não perder a coluna nem os dados).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('activities')
    const campo = col.fields.getByName('status')
    if (!campo) return
    campo.values = ['pendente', 'no prazo', 'atrasada', 'realizada', 'concluída', 'cancelada']
    app.save(col)
  },
  (app) => {
    // Reversão: volta ao conjunto original. Registros com os novos valores
    // deixam de ser válidos enquanto a reversão estiver aplicada.
    const col = app.findCollectionByNameOrId('activities')
    const campo = col.fields.getByName('status')
    if (!campo) return
    campo.values = ['pendente', 'concluída']
    app.save(col)
  },
)
