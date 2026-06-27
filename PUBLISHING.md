# Como publicar no GitHub (passo a passo)

Guia para publicar o **Ciclo de Estudos (versão pública)** no seu GitHub
(`github.com/davisilva169`), criar a página de download (Release) com o `.exe`,
e deixar tudo com a licença MIT. Feito para quem está começando no Git — é só
seguir na ordem.

> Os comandos abaixo rodam no **terminal**, dentro da pasta
> `ciclo-de-estudos-public`. No Windows use o **Git Bash** ou o **PowerShell**.

---

## 0) Antes de começar (uma vez só)

1. Tenha o **Git** instalado: <https://git-scm.com/downloads>.
2. Confirme que está logado no Git com seu nome/email (uma vez por computador):
   ```bash
   git config --global user.name "Davi Silva"
   git config --global user.email "seu-email@exemplo.com"
   ```
3. Tenha uma conta no GitHub: <https://github.com> (usuário `davisilva169`).

---

## 1) Criar o repositório no GitHub (pelo site)

1. Acesse <https://github.com/new>.
2. **Repository name:** `ciclo-de-estudos-public`
3. **Description** (opcional): `App local-first de ciclo de estudos (sem nuvem).`
4. Deixe em **Public**.
5. **NÃO** marque "Add a README", "Add .gitignore" nem "Choose a license" —
   este projeto já tem os três. (Marcar criaria conflito no primeiro push.)
6. Clique em **Create repository**.

O GitHub vai mostrar uma página com comandos. Pode ignorar — use os daqui de
baixo, que já estão prontos.

---

## 2) Enviar o código (primeiro push)

Dentro da pasta `ciclo-de-estudos-public`, rode na ordem:

```bash
# 1. inicia o controle de versão nesta pasta
git init

# 2. adiciona todos os arquivos (o .gitignore já exclui node_modules, dist e release)
git add .

# 3. salva a primeira "fotografia" do projeto
git commit -m "Primeira versão pública do Ciclo de Estudos"

# 4. renomeia a branch principal para main
git branch -M main

# 5. conecta sua pasta ao repositório que você criou no site
git remote add origin https://github.com/davisilva169/ciclo-de-estudos-public.git

# 6. envia tudo para o GitHub
git push -u origin main
```

Se pedir login, o GitHub não aceita mais senha no terminal — use um **token**:
em <https://github.com/settings/tokens> gere um *Personal Access Token
(classic)* com o escopo **repo** e cole no lugar da senha. (Ou instale o
**GitHub CLI**/**Git Credential Manager** para logar pelo navegador.)

Recarregue a página do repositório: seu código já deve estar lá, com o README
aparecendo na home e a licença MIT reconhecida automaticamente.

---

## 3) Gerar o instalador (`.exe`)

Para a página de download funcionar, você precisa do instalador. **No Windows**,
na pasta do projeto:

```bash
npm install
npm run dist
```

Quando terminar, os arquivos ficam na pasta **`release/`**, por exemplo:

- `Ciclo de Estudos Setup 1.0.0.exe`  ← **instalador** (é este o principal)
- `Ciclo de Estudos 1.0.0.exe`        ← versão portátil (opcional)

> Lembrete: a pasta `release/` está no `.gitignore` de propósito — o instalador
> **não** vai junto no `git push`. Ele entra na Release (passo 4).

---

## 4) Criar a Release com o `.exe` (página de download)

1. No repositório, clique na aba **Releases** (lado direito) → **Create a new
   release** (ou **Draft a new release**).
2. **Choose a tag:** digite `v1.0.0` e clique em **Create new tag: v1.0.0 on
   publish**.
3. **Release title:** `v1.0.0`
4. **Describe this release:** escreva o que tem nesta versão, por ex.:
   ```
   Primeira versão pública do Ciclo de Estudos.
   - 100% local (sem nuvem/login)
   - Ciclos, pomodoro, calendário, estatísticas, múltiplos perfis
   - Exportar/Importar backup em .json

   Para instalar no Windows: baixe o "Ciclo de Estudos Setup 1.0.0.exe" abaixo.
   ```
5. **Anexe o instalador:** arraste o arquivo
   `Ciclo de Estudos Setup 1.0.0.exe` (da pasta `release/`) para a área
   **"Attach binaries by dropping them here or selecting them"**.
6. Clique em **Publish release**.

Pronto. Agora qualquer pessoa pode baixar o `.exe` na aba **Releases**. O link
`../../releases` que está no README leva direto pra lá.

---

## 5) Atualizar o app no futuro

Quando fizer mudanças no código:

```bash
git add .
git commit -m "Descreva o que mudou"
git push
```

Quando quiser lançar uma nova versão com instalador:

1. Suba o número da versão em `package.json` (ex.: `"version": "1.1.0"`).
2. `git add . && git commit -m "Versão 1.1.0" && git push`
3. Gere de novo: `npm run dist`.
4. Crie uma nova **Release** com a tag `v1.1.0` e anexe o novo `.exe`
   (repita o passo 4).

---

## Sobre a licença (MIT)

O arquivo [`LICENSE`](./LICENSE) é a licença **MIT**: permite que qualquer um use,
copie e modifique o código, desde que mantenha o aviso de copyright. O GitHub
detecta esse arquivo sozinho e mostra "MIT" na página do repositório — você não
precisa configurar nada além de já tê-lo na pasta (e ele já está).
