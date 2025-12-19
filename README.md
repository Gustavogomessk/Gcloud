Documento de Descrição do Sistema de Armazenamento e Colaboração em Nuvem
1. Visão Geral do Sistema

O sistema proposto consiste em uma plataforma de armazenamento, sincronização, comunicação e gestão em nuvem, inspirada em soluções como o Nextcloud, voltada prioritariamente para dispositivos móveis, mas também acessível via Web.
Seu objetivo é oferecer segurança, organização, colaboração e controle administrativo completo, tanto para usuários pessoais quanto para ambientes corporativos.
A infraestrutura será hospedada em um servidor Linux local, garantindo maior controle, monitoramento e autonomia, com políticas rigorosas de backup diário, segurança e auditoria de atividades.

2. Funcionalidades Principais
2.1 Armazenamento de Arquivos
O usuário poderá armazenar qualquer tipo de arquivo.
Organização livre por pastas e subpastas.
Possibilidade de renomear, mover, excluir e restaurar arquivos.
Cada arquivo contará com um histórico de atividades, permitindo visualizar alterações e recuperar versões anteriores, semelhante ao Google Drive.

2.2 Sincronização de Galeria
Sincronização automática de fotos e vídeos do dispositivo móvel.
O usuário poderá definir preferências de sincronização (automática ou manual).
Os arquivos sincronizados serão utilizados posteriormente na retrospectiva anual.

2.3 Meus Arquivos
Área principal do usuário, funcionando como a Home do sistema.
Espaço dedicado exclusivamente aos documentos pessoais do usuário.
Total controle de organização, histórico e backup.

2.4 Grupos
Contas Corporativas
Grupos criados e gerenciados exclusivamente pelo Administrador Corporativo.

O administrador pode:
Criar grupos
Adicionar e remover membros
Os membros não podem sair do grupo por conta própria; apenas o administrador pode removê-los.
Pode alterar a forma de visualização (Apneas leitura, controle total...) 

Contas Pessoais
O próprio usuário pode:
Criar grupos
Adicionar membros
Os membros podem sair livremente do grupo.
Apenas o proprietário do grupo pode excluí-lo.

2.5 Chats
Conta Corporativa
Comunicação restrita apenas entre membros da mesma corporação.
Busca de usuários realizada por e-mail corporativo.
Ambiente fechado e seguro para troca de mensagens internas.
Conta Pessoal
Comunicação entre contas pessoais por meio do e-mail.
Chat direto e simples, mantendo a privacidade do usuário.

2.6 Atividades e Auditoria
Registro completo de todas as ações realizadas pelo usuário:
Uploads
Exclusões
Movimentações
Alterações de arquivos
Cada arquivo possui um log individual de atividades.
Possibilidade de restaurar backups específicos de um arquivo.

2.7 Backups

Backups diários obrigatórios, podendo ser:
Automáticos
Manuais
A política de backup será controlada pelo Administrador Global.

Serão realizados backups de:
Banco de dados
Arquivos do sistema
Informações dos usuários
Os backups serão armazenados em HD externo, utilizando o Syncovery.

O sistema contará com um Centro de Administração de Backups, permitindo:
Verificação de status
Histórico de execuções
Alertas de falhas

2.8 Administração Global

O Administrador Global terá acesso total ao sistema, podendo:
Gerenciar grupos empresariais
Enviar notificações de:
Faturas
Avisos administrativos

Desativar:
Grupos inteiros
Usuários individuais

Atuar em casos de:
Denúncias
Violações
Adversidades

Além disso, o painel administrativo permitirá:
Monitoramento do servidor Linux
Gestão de usuários
Desativação de contas
Alteração de senhas
Visualização de gráficos e métricas do sistema
Gestão completa da plataforma e Armazenamento usado
Backups..

2.9 Retrospectiva Anual
Ao final de cada ano, o sistema exibirá uma retrospectiva personalizada, inspirada no Spotify Wrapped.
Serão exibidas:
- Fotos sincronizadas
- Momentos marcantes do usuário
- Experiência visual e interativa.

3. Segurança e Autenticação
Login realizado por e-mail.
Suporte à autenticação em dois fatores (2FA).
Controle rigoroso de permissões conforme o tipo de conta (pessoal ou corporativa).

4. Tecnologias e Arquitetura
Frontend: Next.js com shadcn/ui, priorizando um design moderno, bonito e dinâmico.
Backend: Estrutura escalável e segura.
Banco de Dados: Executado em Docker.
Hospedagem: Servidor Linux local.
Backups: Syncovery + HD externo.
Sistema inspirado conceitualmente no Nextcloud, com foco em controle total e personalização.

5. Considerações Finais
O sistema foi idealizado para unir armazenamento seguro, colaboração eficiente, comunicação integrada e administração completa, oferecendo uma experiência moderna tanto para usuários comuns quanto para ambientes corporativos, sempre priorizando segurança, controle e usabilidade.
