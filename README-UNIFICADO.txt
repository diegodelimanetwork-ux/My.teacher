MY.TEACHER UNIFIED v3

Esta versão junta:
- 4 Academies: VSPP, Hotel, Restaurant e Conversation
- login/cadastro local atual
- calibragem adaptativa
- 4 níveis
- Fundamentals e missões
- painel do supervisor
- fórum com comentários, respostas e réplicas
- Conversation Rooms criadas pelos alunos
- salas e mensagens em tempo real via Supabase
- fórum sincronizado via Supabase community_state
- deploy estático no Vercel

ANTES DO DEPLOY:
1. No Supabase SQL Editor, rode MIGRACAO-SUPABASE-v3.sql.
2. Substitua os arquivos do repositório GitHub pelos arquivos desta pasta.
3. Faça Commit changes.
4. O Vercel redeploya automaticamente.

IMPORTANTE:
O login pedagógico e o progresso ainda usam armazenamento local do aparelho nesta versão. A comunidade é online. A próxima migração comercial deve levar contas, progresso e supervisor para o banco.

VERSÃO v4 — MELHORIAS DE CONVERSATION ROOMS
- Auto-scroll: a conversa acompanha automaticamente as mensagens mais recentes.
- Lista de mensagens com área rolável em telas pequenas.
- Presença online real por Academy via Supabase Realtime Presence.
- Indicador no topo: bolinha verde + quantidade de sessões online.
- Não exige nova migração SQL para estas duas melhorias.

=== NOVIDADES v5 ===
- @menções dentro das Conversation Rooms, com contador no sino.
- Aluno IA adaptativo (Alpha) quando não há outro aluno online na Academy.
- Gravação e envio de áudio nas salas usando Supabase Storage.
- Mantidos auto-scroll e contador de presença online da v4.

IMPORTANTE PARA ÁUDIO:
Execute uma vez o arquivo MIGRACAO-SUPABASE-v5-AUDIO.sql no SQL Editor do Supabase.
Sem esse SQL, texto, presença, auto-scroll, menções e Aluno IA continuam funcionando; somente o envio de áudio falhará.
O microfone exige site em HTTPS (Vercel/Netlify normalmente já atendem isso) e permissão do usuário no navegador.

VERSÃO v6 — CORREÇÃO DE SINCRONIZAÇÃO DAS SALAS
- Realtime de rooms agora é filtrado pela Academy atual.
- Reconexão automática quando o canal Realtime cai, fecha ou expira.
- Atualização de segurança a cada 4 segundos enquanto a aba de salas está aberta.
- Atualização imediata ao voltar para o app/aba ou quando a internet retorna.
- Criação de sala só é confirmada na interface depois que o Supabase devolve o registro criado.
- Proteção contra resposta antiga de outra Academy sobrescrever a lista atual.
- Não exige nova migração SQL além das migrações anteriores já aplicadas.
