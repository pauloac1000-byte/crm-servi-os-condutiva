/// <reference path="../pb_data/types.d.ts" />

// Restringe a coleção users ao administrador de gestão (paulo@condutiva.com.br):
// - list: somente o administrador de gestão (nenhuma listagem geral para outros);
// - view: autenticados podem ver um registro por id (necessário para os relations
//   que exibem nome de responsável via expand — funil, contratos, visitas);
// - create/delete: somente o administrador de gestão;
// - update: administrador de gestão, ou o próprio usuário (troca de senha; o hook
//   impede alterar papel/perfil).

const GESTAO = "@request.auth.email = 'paulo@condutiva.com.br'"

migrate(
  (app) => {
    const c = app.findCollectionByNameOrId('users')
    c.listRule = GESTAO
    c.viewRule = "@request.auth.id != ''"
    c.createRule = GESTAO
    c.updateRule = `${GESTAO} || (@request.auth.id != '' && id = @request.auth.id)`
    c.deleteRule = `${GESTAO} && id != @request.auth.id`
    app.save(c)
  },
  (app) => {
    const c = app.findCollectionByNameOrId('users')
    c.listRule =
      "@request.auth.id != '' && (@request.auth.perfil = 'admin' || @request.auth.role = 'admin') || (@request.auth.id != '' && id = @request.auth.id)"
    c.viewRule =
      "@request.auth.id != '' && (@request.auth.perfil = 'admin' || @request.auth.role = 'admin') || (@request.auth.id != '' && id = @request.auth.id)"
    c.createRule =
      "(@request.auth.id = '' && @request.body.role != 'admin') || (@request.auth.id != '' && @request.auth.role = 'admin')"
    c.updateRule =
      "@request.auth.id != '' && (@request.auth.perfil = 'admin' || @request.auth.role = 'admin') || (@request.auth.id != '' && id = @request.auth.id && @request.body.role:changed = false && @request.body.perfil:changed = false)"
    c.deleteRule =
      "@request.auth.id != '' && @request.auth.role = 'admin' && id != @request.auth.id"
    app.save(c)
  },
)
