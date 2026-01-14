# Credenciais do Administrador Global

## Login Inicial

**Email:** `admin@gcloud.com`  
**Senha:** `admin123`

⚠️ **IMPORTANTE:** Altere a senha após o primeiro login através do painel administrativo!

## Como executar o seed novamente

Se precisar recriar o administrador, execute:

```bash
cd backend
npm run seed
```

O script verifica se já existe um admin antes de criar um novo, então é seguro executar múltiplas vezes.

## Funcionalidades do Administrador

O administrador global tem acesso a:

- Painel administrativo completo
- Gerenciamento de usuários (ativar/desativar, alterar senhas)
- Visualização de estatísticas do sistema
- Gerenciamento de backups
- Aprovação de convites empresariais
- Criação de empresas
- Criação de grupos corporativos


## Backup via painel administrativo

- O backup DB usa o utilitário `pg_dump` (deve estar disponível no servidor onde a API roda).
- Configure um diretório de destino com a variável de ambiente `BACKUP_DIR` (padrão: `<repo_root>/backups`).
- O botão do painel dispara um dump do banco e copia a cópia dos arquivos (pasta `uploads`) para um diretório com timestamp e registra o log em `BackupLog`.

