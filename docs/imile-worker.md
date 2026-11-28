# Robô do IMILE (Cloudflare Worker)

Código: `docs/imile-worker.js`. O robô faz TODO o trabalho pesado: monta as listas (sellers com quantidade de pacotes e motoristas = base de Rotas + IMILE), executa as trocas de motorista por seller em etapas (conferindo pacote a pacote, com rodadas e varredura final), guarda o histórico do dia e faz a desatribuição de 21 dias (manual e automática às 23:00). A página (`portal/imile.js`) só pede a lista pronta, manda "trocar" e mostra o histórico.

## Criar / atualizar
Texto pronto para o agente (Claude Desktop / Chrome): `docs/TEXTO-ATUALIZAR-ROBO.txt` (já com o código inteiro). Resumo:
1. Worker `getlog-imile`: colar o código de `imile-worker.js` e publicar.
2. KV `SESSAO` ligado ao Worker (variável SESSAO). Segredos: `TOKEN`, `IMILE_TOKEN`, `IMILE_USERCODE`.
3. Plano: funciona no **gratuito** (lê os pacotes em etapas de no máx. 28 chamadas, dentro do limite de 50 por execução, contando o KV). O plano **Workers Paid (US$ 5/mês)** é opcional e mais folgado (evita o limite de 10 ms de CPU); se ativar, crie a variável de texto `PLANO_PAGO=1`.
4. Cron `* * * * *` (a cada minuto): continua trocas paradas, mantém a lista pronta e dispara a desatribuição às 23:00 de Brasília (02:00 UTC).
5. Portal > Usuários e acessos > Configurações do sistema > "Conectar a Troca de motorista ao IMILE": endereço do Worker + `TOKEN`.

## Atualização da lista (sellers, CEPs, endereços, motoristas)
Só **1 vez por dia, a partir das 10h de Brasília** (primeira consulta da tela ou cron depois das 10h), e depois **só quando alguém clica no ícone ↻** ao lado do texto "atualizado hoje às ...". A tela abre na hora com a última lista guardada. Na montagem, o robô lê os pacotes atribuídos em etapas (cada consulta da tela empurra uma etapa; o cron de 1 min continua sozinho) e mostra o progresso real em barra. As opções **CEP** e **Endereço** usam os campos do seller (`consignor*`/`sender*`/`shipper*`/`seller*`/`pickup*`) detectados automaticamente; campos do destinatário (`receiver*`, `consignee*`, `delivery*`...) são ignorados.

## Troca por Seller, CEP ou Endereço
A tela manda `{acao:'trocar', tipo:'seller'|'cep'|'end', alvo, motorista}`. CEP = 8 dígitos (ou 5, para a região); endereço = texto exato da lista ou trecho único (se bater com mais de um endereço, o robô recusa e não troca nada). A troca roda em etapas (cada pedido `avancar` {id} = uma execução do robô): leitura das páginas → desatribuição (lotes de 200) → atribuição (lotes de 300) → conferência, em até 3 rodadas + varredura final. O histórico do dia (Seller/CEP/Endereço, motorista atual, horário, % ou 100%) fica no KV (`h:AAAA-MM-DD:id`) e some em 2 dias.

## Velocidade
A lista de sellers/motoristas é montada em segundo plano (cron de 1 min + sob demanda): as páginas de pacotes são lidas 6 ao mesmo tempo (`ESCANEAR_PARALELO`, padrão 6) junto com a base de Rotas e a busca de motoristas. Com 30.700 pacotes (31 páginas) e 250 ms por chamada: 8,2 s → 1,6 s. Na 1ª montagem o robô grava o progresso real (`cat_prog`), que a tela mostra em barra com porcentagem e "faltam ~N s". O portal guarda a última lista (sessionStorage), abre na hora e atualiza em segundo plano; também a pré-carrega ao entrar no portal.

## Login automático do IMILE (variáveis do Worker)
Secrets `IMILE_USER` e `IMILE_PASS`; texto `IMILE_LOGIN_URL`, `IMILE_LOGIN_BODY` (modelo JSON com `{{USER}}`, `{{PASS}}`, `{{PASS_MD5}}`, `{{PASS_SHA256}}`, `{{PASS_B64}}`), `IMILE_TOKEN_PATH` (ex.: `resultObject.accessToken` ou `cookie:NOME`), opcionais `IMILE_LOGIN_HEADERS` e `IMILE_TOKEN_TTL_MIN` (padrão 360). O robô guarda o token no KV e entra de novo sozinho quando o IMILE devolve 401/403. Teste: ação `loginTeste` (nunca devolve o token). A senha nunca aparece em respostas nem no KV.

## Ações (POST JSON com `t` = TOKEN)
`ping`, `lista` (listas prontas; `tipo:'cep'|'end'` para as outras listas; `atualizar:true` = botão ↻; o portal informa URL/token da Rotas uma vez), `trocar` {tipo, alvo, motorista}, `hist` (histórico do dia, só leitura), `avancar` {id} (1 etapa de uma troca), `chamar` (ponte para planilhas), `autoGet`/`autoSet`, `desatribuirAgora`, `loginTeste`.

## Dados no KV (somem em 2 dias)
`catalogo`, `cat_cep`, `cat_end`, `cat_job` (montagem em andamento), `ativo:*` (seller/CEP/endereço em troca), `rotas_cfg`, `rotas_nomes`, `h:AAAA-MM-DD:id` (linha do histórico), `j:id` (andamento da troca), `job`/`ultima`/`auto` (desatribuição).

## Pendências conhecidas
- Login automático: falta descobrir o formato do login do IMILE (o agente do Chrome faz isso no texto `TEXTO-ATUALIZAR-ROBO`) e conferir se não há SMS/captcha.
- A busca de motoristas "GET" no IMILE devolve só uma parte (cerca de 50); por isso a lista junta a base de Rotas. O robô resolve o nome escolhido no IMILE na hora da troca.
