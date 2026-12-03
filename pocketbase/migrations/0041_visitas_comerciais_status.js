/// <reference path="../pb_data/types.d.ts" />
// 0041 — adiciona o campo select "status" à coleção visitas_comerciais.
// Valores: pendente | no prazo | atrasada | concluída | cancelada.
// O campo texto "resultado" (eficiência comercial) permanece intacto.
// Backfill de registros antigos sem status → "pendente", via SQL cru
// (record.set no JSVM pode não persistir em backfill de campo).

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('visitas_comerciais')
    if (!col.fields.getByName('status')) {
      col.fields.add(
        new SelectField({
          name: 'status',
          values: ['pendente', 'no prazo', 'atrasada', 'concluída', 'cancelada'],
          maxSelect: 1,
        }),
      )
    }
    app.save(col)

    // Backfill: tudo que ficou sem status passa a ser "pendente".
    app
      .db()
      .newQuery(
        "UPDATE visitas_comerciais SET status = 'pendente' WHERE status = '' OR status IS NULL",
      )
      .execute()
  },
  (app) => {
    const col = app.findCollectionByNameOrId('visitas_comerciais')
    const campo = col.fields.getByName('status')
    if (campo) col.fields.removeByName('status')
    app.save(col)
  },
)
