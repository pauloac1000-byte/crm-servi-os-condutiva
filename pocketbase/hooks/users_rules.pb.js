// pb_hooks para a coleção users — gestão exclusiva do administrador
// (paulo@condutiva.com.br). Toda a lógica vive INLINE dentro de cada callback:
// a JSVM do PocketBase executa callbacks em um pool separado e declarações no
// topo do arquivo não são visíveis lá (erro "Hook scoping error").
// ATENÇÃO: e.next() em TODOS os caminhos de sucesso — sem ele o PocketBase pula
// a gravação e responde 200. Bloqueios usam throw, nunca return silencioso.
// Os hooks *Request são os que recebem e.auth (os onRecord* simples não recebem).

onRecordCreate((e) => {
  // Garante papel padrão 'user' quando a criação não define um
  const role = e.record.getString('role')
  if (!role) {
    e.record.set('role', 'user')
  }
  e.next()
}, 'users')

onRecordCreateRequest((e) => {
  // Criação de usuários somente pelo administrador de gestão (conta já ativa)
  const emailAuth = !!e.auth ? (e.auth.getString('email') || '').toLowerCase() : ''
  if (emailAuth !== 'paulo@condutiva.com.br') {
    throw new ForbiddenError(
      'Apenas o administrador (paulo@condutiva.com.br) pode cadastrar usuários.',
    )
  }
  e.next()
}, 'users')

onRecordUpdateRequest((e) => {
  const emailAuth = !!e.auth ? (e.auth.getString('email') || '').toLowerCase() : ''
  const ehAdminGestao = emailAuth === 'paulo@condutiva.com.br'
  const ehSelf = !!e.auth && e.auth.id === e.record.id

  if (!ehAdminGestao) {
    // Usuário comum só pode alterar o próprio cadastro (ex.: trocar a senha),
    // sem mexer em papel ou perfil
    if (!ehSelf) {
      throw new ForbiddenError(
        'Apenas o administrador (paulo@condutiva.com.br) pode alterar outros usuários.',
      )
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

  // O administrador de gestão não pode remover o próprio papel de administrador
  if (ehSelf) {
    const originalRole = e.record.original().getString('role')
    const newRole = e.record.getString('role')
    if (originalRole === 'admin' && newRole !== 'admin') {
      throw new ForbiddenError('Você não pode remover seu próprio papel de administrador.')
    }
  }
  e.next()
}, 'users')

onRecordDeleteRequest((e) => {
  const emailAuth = !!e.auth ? (e.auth.getString('email') || '').toLowerCase() : ''
  if (emailAuth !== 'paulo@condutiva.com.br') {
    throw new ForbiddenError(
      'Apenas o administrador (paulo@condutiva.com.br) pode excluir usuários.',
    )
  }
  if (e.auth.id === e.record.id) {
    throw new ForbiddenError('Você não pode excluir a própria conta de administrador.')
  }
  e.next()
}, 'users')
