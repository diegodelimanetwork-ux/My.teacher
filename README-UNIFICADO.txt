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
