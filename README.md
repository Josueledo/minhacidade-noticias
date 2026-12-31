# Central Carlos Chagas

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

Todos entram pela mesma tela (**Entrar**). Quem tem o UID na coleção `admins` recebe o painel; os demais entram como leitores e podem enviar notícias, eventos, vagas e anúncios e comentar. Classificados são combinados pelo WhatsApp. Nada enviado por leitor aparece sem aprovação.

## Site principal e portal antigo

- `index.html`: o site principal, o app Central Carlos Chagas (Início com lojas e ofertas, Marketplace, Feed). Usa o mesmo Firebase, as mesmas contas (com CPF) e as mesmas regras. Lê `js/config.js` e o SDK em `js/vendor/`.
- `portal.html`: o portal antigo, fora do ar para o público (não aparece no Google). Continua aqui porque tem o painel de administração (aprovar notícias, eventos, classificados, vagas e comentários, publicar notícias e anúncios), os Termos de uso e a Política de Privacidade. Os links antigos `#termos`, `#privacidade`, `#utilidade` e `#painel` abrem nele.
- `app/`: só redireciona para o site principal, para quem tiver o link antigo.
- Lojas novas entram como "pendente". Quem é administrador aprova ou recusa em **Minha conta**.
- Avaliações: a nota e o comentário ficam em `reviews`, sem identificar quem avaliou. O vínculo com a pessoa fica em `stores/{loja}/ratings/{uid}` só para valer uma avaliação por conta, e só a própria pessoa lê.
- Depois de mudar `firestore.rules`, publique as regras (no Cloud Shell, dentro da pasta do repositório): `bash tools/publicar_regras.sh`. Sem isso, as lojas e avaliações não carregam.

## Segurança e LGPD

- As permissões são conferidas no servidor, em `firestore.rules`. Esconder botões no site é só aparência.
- Ninguém vira administrador pelo site: só pelo console do Firebase.
- Enviar notícia ou comentar exige e-mail confirmado, com limite de frequência (5 min e 30 s).
- O cadastro guarda nome, CPF, datas e versão dos termos. Só o próprio dono lê o documento; o painel não mostra CPF. Se for preciso identificar alguém, consulte a coleção `users` no console do Firebase.
- O CPF é conferido pelos dígitos verificadores, o que não prova que pertence à pessoa.
- O leitor baixa os dados e exclui a conta em **Minha conta**.
- As fotos são convertidas no navegador, o que remove a localização e outros dados ocultos.
- A página só executa scripts do próprio site (CSP) e não usa cookies de rastreamento. Os acessos são totais diários.
- Administrador sai sozinho após 1 hora sem uso.
- Ao mudar os termos ou a política (`js/account.js`), atualize `termsVersion` em `js/config.js`.

## Publicar uma mudança

Ao alterar arquivos em `js/` ou `css/`, troque também o número `?v=` em `portal.html`. Sem isso, o leitor pode ver a versão antiga por alguns minutos.

## Arquivos

- `js/config.js`: nome, cidade, contatos, editorias e Firebase
- `css/tokens.css`: design system (cores, fontes, espaçamentos)
- `js/components.js`, `js/pages.js`: componentes e páginas
- `js/account.js`: contas, envio de notícias, privacidade e compartilhamento
- `js/admin.js`: dashboard, aprovação e edição
- `js/db-firebase.js`: leitura e gravação no Firestore
- `firestore.rules`: quem pode ler e gravar

Ícones: Lucide (ISC) e Simple Icons (CC0). Fonte: Inter (OFL). Firebase SDK 13.4.0 (Apache 2.0).
