import React, { useEffect, useMemo, useState } from 'https://esm.sh/react@19.1.1'
import { createRoot } from 'https://esm.sh/react-dom@19.1.1/client'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4'

const h = React.createElement
const SUPABASE_URL = 'https://xxalgpweuqitztxkwini.supabase.co'
const SUPABASE_KEY = 'sb_publishable_AafBNaIq_bfqWSQMQYyTbQ_hu35lcOx'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

const academies = [
  { id: 'security_vspp', name: 'VSPP Academy', icon: '🛡️' },
  { id: 'hotel', name: 'Hotel Academy', icon: '🏨' },
  { id: 'restaurant', name: 'Restaurant Academy', icon: '🍽️' },
  { id: 'conversation', name: 'Conversation Academy', icon: '💬' }
]

function Logo({ compact = false }) {
  return h('div', { className: compact ? 'logo compact' : 'logo' },
    h('div', { className: 'mark' }, h('b', null, 'M'), h('i', null, 'Y')),
    !compact && h(React.Fragment, null,
      h('div', { className: 'brand' }, h('span', null, 'my.'), h('em', null, 'teacher')),
      h('small', null, 'Sua nova forma de aprender inglês')
    )
  )
}

function App() {
  const [session, setSession] = useState(null)
  const [name, setName] = useState(localStorage.getItem('myteacher_name') || '')
  const [academy, setAcademy] = useState(localStorage.getItem('myteacher_academy') || 'conversation')
  const [rooms, setRooms] = useState([])
  const [activeRoom, setActiveRoom] = useState(null)
  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('Conectando...')
  const [roomName, setRoomName] = useState('')
  const [duration, setDuration] = useState('1440')
  const [capacity, setCapacity] = useState('4')
  const [level, setLevel] = useState('all')
  const [englishOnly, setEnglishOnly] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const me = session?.user
  const academyInfo = useMemo(() => academies.find(a => a.id === academy), [academy])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setStatus('Conectando ao Supabase...')
      const { data: { session: existing }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (existing) {
        if (mounted) { setSession(existing); setStatus('Online e autenticado') }
      } else {
        const { data, error } = await supabase.auth.signInAnonymously()
        if (error) setStatus(`Erro de login: ${error.message}`)
        else if (mounted) { setSession(data.session); setStatus('Online e autenticado') }
      }
    })()
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => { mounted = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!session || !name.trim()) return
    loadRooms()
    const channel = supabase.channel(`rooms:${academy}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, loadRooms)
      .subscribe(s => setStatus(s === 'SUBSCRIBED' ? 'Online e sincronizado' : 'Conectando...'))
    return () => { supabase.removeChannel(channel) }
  }, [session, academy, name])

  useEffect(() => {
    if (!activeRoom) return
    loadMessages(activeRoom.id)
    const channel = supabase.channel(`messages:${activeRoom.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_messages', filter: `room_id=eq.${activeRoom.id}` }, () => loadMessages(activeRoom.id))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [activeRoom?.id])

  async function loadRooms() {
    const { data, error } = await supabase.from('rooms')
      .select('*').eq('academy', academy).eq('closed', false)
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false })
    if (error) setStatus(`Erro: ${error.message}`)
    else setRooms(data || [])
  }

  async function loadMessages(roomId) {
    const { data, error } = await supabase.from('room_messages')
      .select('*').eq('room_id', roomId).order('created_at', { ascending: true })
    if (!error) setMessages(data || [])
  }

  function saveProfile() {
    const clean = name.trim()
    if (!clean) return
    localStorage.setItem('myteacher_name', clean)
    localStorage.setItem('myteacher_academy', academy)
    setName(clean)
  }

  async function createRoom(event) {
    event.preventDefault()
    const cleanName = roomName.trim()
    if (!cleanName) {
      setStatus('Digite um nome para a sala.')
      return
    }
    if (!me) {
      setStatus('A autenticação ainda não terminou. Aguarde alguns segundos e tente novamente.')
      return
    }

    setBusy(true)
    setStatus('Criando sala...')
    try {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const { count, error: countError } = await supabase
        .from('rooms')
        .select('*', { count: 'exact', head: true })
        .eq('host_id', me.id)
        .gte('created_at', today.toISOString())

      if (countError) throw countError
      if ((count || 0) >= 2) {
        setStatus('Limite de duas salas por dia atingido.')
        return
      }

      const payload = {
        academy,
        name: cleanName,
        level,
        capacity: Number(capacity),
        english_only: englishOnly,
        host_id: me.id,
        host_name: name.trim(),
        expires_at: new Date(Date.now() + Number(duration) * 60000).toISOString()
      }

      const { error } = await supabase.from('rooms').insert(payload)
      if (error) throw error

      setRoomName('')
      setStatus('Sala criada com sucesso.')
      await loadRooms()
    } catch (error) {
      console.error('Erro ao criar sala:', error)
      setStatus(`Não foi possível criar a sala: ${error.message || error}`)
    } finally {
      setBusy(false)
    }
  }

  async function sendMessage(event) {
    event.preventDefault()
    if (!message.trim() || !activeRoom || !me) return
    const { error } = await supabase.from('room_messages').insert({
      room_id: activeRoom.id, author_id: me.id, author_name: name, body: message.trim()
    })
    if (error) alert(error.message)
    else setMessage('')
  }

  async function closeRoom(room) {
    if (room.host_id !== me?.id) return
    await supabase.from('rooms').update({ closed: true }).eq('id', room.id)
    setActiveRoom(null)
    await loadRooms()
  }

  if (!name.trim()) {
    return h('main', { className: 'center' }, h('section', { className: 'card login' },
      h(Logo), h('h1', null, 'Teste online em dois celulares'),
      h('p', null, 'Digite um nome para aparecer nas salas.'),
      h('input', { value: name, onChange: e => setName(e.target.value), placeholder: 'Seu nome' }),
      h('label', null, 'Academy'),
      h('select', { value: academy, onChange: e => setAcademy(e.target.value) },
        academies.map(a => h('option', { key: a.id, value: a.id }, `${a.icon} ${a.name}`))
      ),
      h('button', { onClick: saveProfile }, 'Entrar'), h('small', null, status)
    ))
  }

  const header = h('header', null,
    h(Logo, { compact: true }),
    h('div', null, h('strong', null, `${academyInfo.icon} ${academyInfo.name}`), h('small', null, status)),
    h('button', { className: 'ghost', onClick: () => { localStorage.removeItem('myteacher_name'); setName('') } }, 'Trocar usuário')
  )

  if (activeRoom) {
    return h('main', { className: 'app' }, header,
      h('section', { className: 'card chat' },
        h('div', { className: 'chatHead' },
          h('div', null, h('h2', null, activeRoom.name), h('small', null, `Host: ${activeRoom.host_name}`)),
          h('button', { className: 'ghost', onClick: () => setActiveRoom(null) }, 'Sair da sala')
        ),
        h('div', { className: 'messages' }, messages.map(m => h('div', {
          key: m.id, className: m.author_id === me?.id ? 'msg mine' : 'msg'
        }, h('strong', null, m.author_name), h('span', null, m.body),
        h('small', null, new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))))),
        h('form', { className: 'send', onSubmit: sendMessage },
          h('input', { value: message, onChange: e => setMessage(e.target.value), maxLength: 240, placeholder: 'Escreva uma mensagem' }),
          h('button', null, 'Enviar'))
      ))
  }

  return h('main', { className: 'app' }, header,
    h('section', { className: 'card' }, h('h2', null, 'Criar Conversation Room'),
      h('form', { className: 'grid', onSubmit: createRoom },
        h('input', { value: roomName, onChange: e => setRoomName(e.target.value), placeholder: 'Nome da sala', maxLength: 60 }),
        h('select', { value: level, onChange: e => setLevel(e.target.value) },
          h('option', { value: 'all' }, 'Todos os níveis'), h('option', { value: 'pre_beginner' }, 'Pré-iniciante'), h('option', { value: 'beginner' }, 'Iniciante'), h('option', { value: 'intermediate' }, 'Intermediário'), h('option', { value: 'advanced' }, 'Avançado')),
        h('select', { value: capacity, onChange: e => setCapacity(e.target.value) }, h('option', { value: '2' }, '2 pessoas'), h('option', { value: '4' }, '4 pessoas'), h('option', { value: '8' }, '8 pessoas')),
        h('select', { value: duration, onChange: e => setDuration(e.target.value) }, h('option', { value: '30' }, '30 minutos'), h('option', { value: '60' }, '1 hora'), h('option', { value: '1440' }, '24 horas')),
        h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: englishOnly, onChange: e => setEnglishOnly(e.target.checked) }), ' English only'),
        h('button', { disabled: busy || !me }, busy ? 'Criando...' : !me ? 'Conectando...' : 'Criar sala')
      ),
      h('p', { className: status.startsWith('Não foi possível') || status.startsWith('Erro') ? 'errorText' : 'statusText' }, status)
    ),
    h('section', { className: 'card' }, h('h2', null, 'Salas disponíveis'),
      h('div', { className: 'rooms' },
        rooms.length === 0 && h('p', null, 'Nenhuma sala criada nesta Academy.'),
        rooms.map(room => h('article', { key: room.id, className: 'room' },
          h('div', null, h('strong', null, room.name),
            h('small', null, `Host: ${room.host_name} · ${room.capacity} vagas · ${room.english_only ? 'English only' : 'Português permitido'}`),
            h('small', null, `Expira: ${new Date(room.expires_at).toLocaleString('pt-BR')}`)),
          h('button', { onClick: () => setActiveRoom(room) }, 'Entrar'),
          room.host_id === me?.id && h('button', { className: 'danger', onClick: () => closeRoom(room) }, 'Encerrar')
        ))
      )))
}

createRoot(document.getElementById('root')).render(h(App))
