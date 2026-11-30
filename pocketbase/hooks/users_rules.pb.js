// pb_hooks for users collection security and defaults.
// ATENÇÃO: e.next() é chamado em TODOS os caminhos de sucesso — um callback que
// termina sem e.next() faz o PocketBase PULAR a gravação enquanto a API
// responde 200 (bug já visto: usuário criado/editado não persistia).
// Bloqueios usam throw, nunca return silencioso.
// Os *Request hooks são os que recebem e.auth (os onRecord* simples não recebem).

var ADMIN_GESTAO_EMAIL = 'paulo@condutiva.com.br'

function ehAdminGestao(auth) {
  return !!auth && (auth.getString('email') || '').toLowerCase() === ADMIN_GESTAO_EMAIL
}

onRecordCreate((e) => {
  // Ensure default role is 'user' if not explicitly defined
  const role = e.record.getString('role')
  if (!role) {
    e.record.set('role', 'user')
  }
  e.next()
}, 'users')

onRecordCreateRequest((e) => {
  // Criação de usuários somente pelo administrador de gestão (conta já ativa)
  if (!ehAdminGestao(e.auth)) {
    throw new ForbiddenError('Apenas o administrador pode cadastrar usuários.')
  }
  e.next()
}, 'users')

onRecordUpdateRequest((e) => {
  const ehSelf = !!e.auth && e.auth.id === e.record.id

  if (!ehAdminGestao(e.auth)) {
    // Usuário comum só pode trocar a própria senha/dados sem mexer em papel ou perfil
    if (!ehSelf) {
      throw new ForbiddenError('Apenas o administrador pode alterar outros usuários.')
    }
    if (
      e.record.original().getString('role') !== e.record.getString('role') ||
      e.record.original().getString('perfil') !== e.record.getString('perfil')
    ) {
      throw new ForbiddenError('Você não pode alterar seu próprio papel ou perfil.')
    }
    e.next()
    return
  }

  // Administrador de gestão não pode remover o próprio papel de administrador
  if (ehSelf) {
    const originalRole = e.record.original().getString('role')
    const newRole = e.record.getString('role')
    if (originalRole === 'admin' && newRole !== 'admin') {
      throw new ForbiddenError(
        'Administradores não podem remover seu próprio papel de administrador.',
      )
    }
  }
  e.next()
}, 'users')

onRecordDeleteRequest((e) => {
  if (!ehAdminGestao(e.auth)) {
    throw new ForbiddenError('Apenas o administrador pode excluir usuários.')
  }
  if (e.auth.id === e.record.id) {
    throw new ForbiddenError(
      'Você não pode excluir a própria conta de administrador. Peça a outro administrador, se necessário.',
    )
  }
  e.next()
}, 'users')
