# MinhaCidade Notícias · Carlos Chagas

Portal de notícias locais com painel de administração. HTML, CSS e JavaScript, sem etapa de build. Dados e login no Firebase.

## Conectar o Firebase

1. Em [console.firebase.google.com](https://console.firebase.google.com), crie um projeto (o plano gratuito Spark atende).
2. **Firestore Database** > Criar banco, modo de produção, região `southamerica-east1` (São Paulo).
3. Na aba **Regras** do Firestore, cole o conteúdo de `firestore.rules` e publique.
4. **Authentication** > Método de login > ative **E-mail/senha**. Em **Usuários**, adicione o administrador e copie o UID dele.
5. No Firestore, crie a coleção `admins` com um documento cujo ID é esse UID (um campo qualquer, por exemplo `ativo: true`).
6. **Configurações do projeto** > Seus apps > Web. Copie `apiKey`, `authDomain`, `projectId` e `appId` para `js/config.js`.

Para dar acesso a outra pessoa, repita os passos 4 e 5. A chave em `js/config.js` é pública por natureza; a proteção está nas regras.

## Usar

Entre por **Redação**, no rodapé. Comentários de leitores só aparecem depois de aprovados no painel.

## Arquivos

- `js/config.js`: cidade, contatos, editorias e Firebase
- `css/tokens.css`: design system (cores, fontes, espaçamentos)
- `js/components.js`, `js/pages.js`, `js/admin.js`: componentes, páginas e painel
- `js/db-firebase.js`: leitura e gravação no Firestore
- `firestore.rules`: quem pode ler e gravar

Ícones: Lucide (ISC). Fonte: Inter (OFL). Firebase SDK 13.4.0 (Apache 2.0).
