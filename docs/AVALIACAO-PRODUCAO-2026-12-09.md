# Avaliação de prontidão para produção — 9 de dezembro de 2026

## Veredito

**Nota geral: 5/10 para prontidão de produção. Não liberar publicamente neste estado.** A nota é uma avaliação qualitativa, não uma porcentagem de funcionalidades prontas nem uma certificação de segurança. Existem uma base funcional e controles importantes, mas há falhas objetivas nas verificações locais e faltam evidências essenciais da operação real.

Esta análise cobre o código no commit `b356ab51e4c8fd0626e8a52e9cac9b5ae343f0e5`, os documentos e as verificações locais indicadas abaixo. Não houve inspeção do ambiente de produção, pentest, aprovação jurídica ou validação independente dos serviços externos. A ausência de evidência não prova que uma operação nunca foi realizada.

## Notas por área

| Área | Nota | Avaliação |
| --- | --- | --- |
| Produto e jornada | 5/10 | Há cursos, atividades, progresso, tutoria e telas de carreira; o catálogo de trilhas e a página principal da trilha solicitados ainda não existem. |
| Autenticação e segurança | 6/10 | Há cookies HttpOnly, rotação de refresh, limites e proteção por origem; existem avisos relevantes de dependências, registros de e-mail em logs e funcionalidades de segurança ausentes na interface. |
| Testes e entrega | 5/10 | Há testes automatizados, CI e builds; o lint falhou e há um smoke E2E que procura uma interface antiga. |
| Infraestrutura e operação | 4/10 | Há Compose, monitoramento, preflight e runbooks; isolamento, restauração, alertas e instalação real não foram comprovados nesta análise. |
| Cobrança | 2/10 | Existe simulação e integração sandbox; cobrança real está deliberadamente bloqueada. Para alfa gratuito, essa limitação pode ser aceita no escopo, não como pagamento pronto. |

As notas refletem os riscos conhecidos e as lacunas de evidência, não uma medição estatística ou uma média ponderada.

## O que já existe

- Autenticação por senha e OAuth, recuperação de senha, cookies HttpOnly, rotação e detecção de reuso do refresh token, proteção CSRF por origem e limitação de requisições. Consulte [auth.controller.ts](../apps/api/src/auth/auth.controller.ts), [cookies.util.ts](../apps/api/src/auth/cookies.util.ts) e [csrf-origin.middleware.ts](../apps/api/src/common/middleware/csrf-origin.middleware.ts).
- Execução de código projetada para o Piston, desabilitada por padrão, com gateway para o runner remoto. Isso não comprova o isolamento de uma instalação real. Veja [runner.config.ts](../apps/api/src/config/runner.config.ts) e [ALPHA-LAUNCH.md](ALPHA-LAUNCH.md).
- Controles e rotinas para exportação e exclusão de dados, monitoramento, backup e restauração documentados. Sua presença no repositório não comprova execução ou conformidade legal no ambiente final.
- Pipeline definido para lint, testes, build, smoke E2E e análise de imagens; a definição do pipeline não comprova que ele passou no commit avaliado. Veja [ci.yml](../.github/workflows/ci.yml).
- Cursos, progresso e trilha sugerida possuem implementação; não confundir telas de protótipo com funcionalidades reais.

## Bloqueios e pendências prioritárias

### P0 — antes de qualquer abertura externa

1. **Dependências:** `pnpm audit --prod --audit-level high` reportou 9 avisos: 1 crítico, 4 altos e 4 moderados. Entre os altos/crítico: `cross-spawn` na cadeia de Prisma ([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f)), `effect` ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)) e `dompurify` na cadeia do Monaco ([GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j)). Atualizar ou mitigar, verificar presença nas imagens e aplicabilidade aos caminhos usados, executar auditoria novamente e documentar riscos residuais. O relatório identifica dependências vulneráveis; não demonstra exploração da plataforma.
2. **Dados pessoais em logs:** [admin.service.ts:256](../apps/api/src/admin/admin.service.ts#L256) registra o e-mail de instrutor criado; [dynamic-track.service.ts:988](../apps/api/src/dynamic-track/dynamic-track.service.ts#L988) registra e-mail em falha de envio. Redigir os dados, avaliar outros logs e revisar retenção e acesso aos registros existentes.
3. **Pipeline:** `pnpm lint` falhou em [dynamic-track.service.ts:771](../apps/api/src/dynamic-track/dynamic-track.service.ts#L771), regra `prefer-const`. Corrigir e repetir lint e o pipeline inteiro no commit de release.
4. **Runner:** comprovar VM separada, rede privada, firewall, gateway autenticado, isolamento de execução e smoke real. Enquanto isso, manter o executor desabilitado. O [worker](../docker-compose.piston-worker.yml) usa container privilegiado, o que torna a separação do host especialmente importante.
5. **Operação e privacidade:** executar e registrar migrations em staging, TLS/DNS e restrição de portas, entrega e escalonamento de alertas, restore drill isolado, revisão jurídica da política de idade e do tratamento de dados, consentimento e smoke nos domínios finais. A lista completa está em [ALPHA-LAUNCH.md](ALPHA-LAUNCH.md#evidências-externas-obrigatórias). O arquivo local `.alpha-evidence.json` não estava presente; não foi possível verificar evidências armazenadas em outros lugares.
6. **Teste ponta a ponta:** atualizar e executar o smoke com serviços reais de teste. [smoke.spec.ts:59](../apps/web/e2e/smoke.spec.ts#L59) procura o botão “Ver Ementa”, mas o cartão atual oferece o link “Acessar curso” ([CourseCard.tsx:119](<../apps/web/app/(app)/courses/components/CourseCard.tsx#L119>)). Isso é uma incompatibilidade de seletores identificada por leitura; não foi executado E2E para medir seu resultado. Validar também cadastro, login, recuperação, atividade, execução, progresso, logout e falhas.

### P1 — completar o produto e reduzir riscos

1. **Trilhas:** implementar `/trilhas` e `/trilha` com dados reais e estados de carregamento, vazio e erro. Nenhuma das duas páginas existe neste commit. `/trilha/sugerida` e `/trilha/aguardando` existem, mas não substituem o catálogo solicitado. Não apresentar dados fictícios como reais.
2. **Autenticação de conta:** a tela de segurança informa que 2FA/passkeys, gestão individual de sessões e alteração de senha nessa área não estão disponíveis ([SecurityTab.tsx](<../apps/web/app/(app)/settings/components/SecurityTab.tsx>)). Priorizar proteção reforçada de administradores e recuperação segura. Há logout de todas as sessões via API; isso não equivale a uma lista de dispositivos.
3. **Documentação de cookies:** [AGENTS.md:31](../AGENTS.md#L31) diz `SameSite=Strict`, mas a implementação usa `Lax` por padrão ou `None` configurado, com `Secure` em produção ([cookies.util.ts:37-42](../apps/api/src/auth/cookies.util.ts#L37-L42)). Validar a configuração de domínios, CORS e proteção CSRF em staging e alinhar a documentação ao comportamento escolhido.
4. **Funcionalidades não disponíveis:** preferências de tutoria, chaves Git e outros itens aparecem explicitamente como indisponíveis em Configurações. Definir o escopo do lançamento e manter essas limitações visíveis, sem prometer paridade integral com o protótipo.
5. **Cobrança real:** não habilitar vendas até existir provedor de produção, implementação, conciliação, tratamento de eventos e cancelamentos, testes reais controlados e aprovação operacional/jurídica. [billing.module.ts](../apps/api/src/billing/billing.module.ts) usa simulação ou Mercado Pago sandbox; [secrets.validation.ts](../apps/api/src/config/secrets.validation.ts#L175-L178) bloqueia modo live.

### P2 — melhorias para maturidade

- Medir desempenho, acessibilidade e experiência móvel com metas e dispositivos reais; fazer testes de carga e capacidade antes de ampliar o piloto.
- Tratar avisos do lint, em especial dependências de hooks, e atualizar o comando de lint do Next antes de uma futura migração de versão.
- Ampliar E2E para jornadas de aprendizagem, autorização, privacidade e indisponibilidade dos serviços, incluindo Piston e Gitea em ambiente isolado; testes simulados não provam a integração real.
- Definir responsáveis, metas de recuperação e disponibilidade, retenção de dados, política de rotação de segredos e processo de resposta a incidentes.
- Atualizar [TEST-STRATEGY.md](TEST-STRATEGY.md), que contém medições históricas e não deve ser interpretado como cobertura atual.

## Verificações desta avaliação

Ambiente local Windows, Node `v24.14.0` e pnpm `11.22.0`; o CI configurado usa Node 22. Resultados locais não substituem o pipeline ou o ambiente de destino.

| Verificação | Resultado |
| --- | --- |
| `pnpm --filter @plataforma/web test` | Aprovado: 65 arquivos e 422 testes. |
| Testes dos scripts de preflight e Alertmanager | Aprovados: 9 testes. Não comprovam configuração ou entrega reais. |
| `pnpm audit --prod --audit-level high` | Falhou: 1 crítico, 4 altos e 4 moderados no relatório. |
| `pnpm lint` | Falhou: 1 erro no backend e avisos na API e web. |
| `pnpm --filter @plataforma/api test -- --runInBand` | Aprovado: 160 suítes e 1.619 testes; 1 suíte e 18 testes ignorados. |
| `pnpm build` | Aprovado para API e web; a web apresentou avisos de lint. |
| Compose, migrações em staging, E2E e runner real | Não executados nesta avaliação. O cliente Docker estava instalado, mas o daemon não respondeu. |
| Ambiente público, alertas, backup/restore e revisão jurídica | Não verificados; sem acesso ou evidência nesta análise. |

## Critério de liberação

Para um **alfa gratuito e restrito a maiores de 18 anos**, concluir os bloqueios P0, registrar evidências verificáveis e obter aprovação dos responsáveis. Para produção comercial, além disso, completar o escopo do produto, cobrança real e validações de capacidade e segurança proporcionais ao lançamento. O preflight e esta avaliação não autorizam deploy por si só.

## Progresso posterior — P0 iniciado

Os resultados e a nota acima são o retrato do commit avaliado, não do trabalho posterior ainda não publicado.

- Atualizados `cross-spawn`, `effect`, `dompurify`, Next.js e sua configuração de lint. A nova execução de `pnpm audit --prod --audit-level moderate` não encontrou vulnerabilidades conhecidas. Isso não substitui a análise das imagens de produção nem garante ausência de falhas futuras.
- O CI passa a rejeitar avisos altos e críticos na auditoria de dependências de produção.
- Removidos endereços de e-mail dos logs identificados de criação de instrutor, autenticação, envio de e-mail, trilha e reconciliação de XP. A revisão completa dos demais logs, inclusive mensagens de erro de serviços externos, e a gestão dos registros históricos continuam pendentes.
- Corrigido o erro de lint da trilha e atualizado o smoke do catálogo para a interface atual.
- Após as alterações, passaram o build, o lint com avisos, 1.622 testes da API (18 ignorados) e 422 testes da web. Esses resultados locais não substituem o E2E ou a validação do ambiente final.
- A configuração de desenvolvimento `MAILER_PROVIDER=log` ainda registra o código temporário de verificação e é proibida em produção. Usar apenas SMTP em produção e evitar dados reais no modo de desenvolvimento.
- No P1, foram adicionadas as rotas `/trilhas` e `/trilha`: a primeira apresenta o catálogo e cursos reais; a segunda apresenta progresso agregado e por curso, sem chamá-lo de progresso de uma trilha. A consulta de progresso usa cache separado por usuário.
- Após essas rotas, passaram 436 testes da web, a verificação de tipos, o lint com avisos preexistentes e o build da web.
- Com o Docker ativo, foram aplicadas 53 migrations em PostgreSQL descartável e executados os 15 testes E2E Chromium com API e Redis isolados, incluindo autenticação, catálogo, jornada e jogo. Ajustados testes antigos à confirmação de idade e à interface atual; o teste de credenciais inválidas agora exige resposta 401 e verifica que não há cookies de sessão. O runner e o Gitea permaneceram desabilitados; não houve teste de execução de código nem de integração com Gitea.
- O job E2E do CI foi ajustado para gerar segredos temporários, desabilitar integrações não usadas e aguardar `/health`; sua execução no GitHub ainda não foi verificada. Os dois arquivos Compose passaram em `config -q`, sem iniciar os serviços de produção. O build web de teste precisa receber `NEXT_PUBLIC_API_URL` para autorizar a origem da API na CSP.
- A documentação de cookies em `AGENTS.md` foi alinhada ao código: `SameSite=Lax` por padrão, `None` configurável e `Secure` em produção ou com `None`. A validação de domínios e CSRF em staging ainda falta.
- Foi implementado um catálogo persistente de trilhas com rascunho, ordenação de cursos, publicação e despublicação por administrador, proteção contra edição desatualizada e leitura pública restrita às trilhas publicadas. A migration foi aplicada em banco descartável; não em staging. Cursos referenciados não podem ser excluídos até serem removidos das trilhas; a API informa esse conflito ao tentar excluir.
- Não há sequências curriculares multi-curso aprovadas no repositório e nenhuma trilha é publicada automaticamente. Um administrador precisa definir, revisar e publicar o conteúdo; a estrutura não significa que as trilhas curriculares estejam prontas.
- Após a inclusão do catálogo, passaram 439 testes web, 6 testes direcionados da API, build da web, lint com avisos e 16 testes E2E Chromium com PostgreSQL e Redis descartáveis. O E2E cobre rascunho, autorização, publicação, ordenação, conflito de versão e despublicação. Piston e Gitea permaneceram desabilitados; esses resultados não comprovam operação em produção.
- A gestão de usuários no painel administrativo passou a consultar papel e paginação na API, em vez de filtrar somente os primeiros 100 registros; a busca também está disponível em telas pequenas. O cadastro de instrutor exige uma senha inicial no formulário, evitando criar uma conta com senha gerada que não seria exibida. A seção de instrutores ainda lista apenas a primeira página; use o filtro de instrutor na gestão de usuários para acessar as demais.

Os gates de infraestrutura, privacidade e lançamento descritos neste documento continuam sem comprovação nesta sessão; o P0 não está concluído.

## Painel administrativo — ampliação posterior

A rota `/admin` passou a oferecer uma central de ferramentas, menu por área com rolagem em desktop e celular e links diretos por fragmento (por exemplo, `/admin#organizations`). A interface só monta as ferramentas após confirmar uma sessão administrativa; as permissões continuam sendo impostas pela API, não pelo menu.

| Área | Operações disponíveis |
| --- | --- |
| Usuários e instrutores | Busca e filtro no servidor, paginação, cadastro de instrutor, alteração de papel e concessão manual de plano. Alterações sensíveis pedem confirmação; o servidor impede a remoção do próprio acesso administrativo. |
| Cursos | Criação, edição de título/descrição e exclusão com confirmação de perda dos dados dependentes. Cursos vinculados a trilhas exigem remoção dos vínculos antes da exclusão. |
| Atividades | Criação, edição e exclusão por curso; enunciado, instruções, linguagem, código inicial, testes públicos/ocultos, referência, conceitos, ordem e limites do executor. Não executa código no processo da API. |
| Trilhas | Área própria para rascunhos, ordenação e publicação/despublicação das sequências de cursos. |
| Certificados | Busca e paginação de emissões registradas, verificação pública e revogação auditada. Não há emissão administrativa sem conclusão real. |
| Organizações | Listagem global, criação, edição de nome/licenças, consulta de membros, adição de conta existente e remoção. Alterações são auditadas; adesões e reduções de licenças bloqueiam a mesma organização na transação para preservar a capacidade. |
| Cobrança | Consulta paginada de assinaturas por status e diagnóstico da configuração. Não habilita cobrança real ou modifica eventos financeiros. |
| Comunidade | Consulta de publicações sinalizadas, ocultação e dispensa de denúncia com confirmação humana. |
| Atendimento | Consulta paginada e busca por remetente das mensagens do formulário de contato. Texto recebido é exibido como texto, sem executar HTML. |
| IA, conhecimento e operação | Mantidas as áreas de salas de IA, curadoria/KMS, filas, diagnósticos, saúde, auditoria e funil. |

As novas listagens globais de certificados, organizações e mensagens são restritas a administradores, validam paginação e enviam `Cache-Control: no-store`. As consultas das novas ferramentas no navegador separam o cache por conta e descartam os dados ao desmontar.

**Limites ainda existentes:** não há suspensão/reativação de contas, gestão individual de sessões, estorno/cancelamento administrativo de pagamentos ou edição arbitrária das configurações de infraestrutura. Certificados legados ainda não sincronizados na tabela de emissões não aparecem na nova listagem. A criação e a alteração de atividades, bem como a moderação, ainda não alimentam a auditoria administrativa central. Segredos, deploy, políticas jurídicas e aprovações externas não são substituídos por controles no painel. Portanto, esta ampliação não significa gestão completa de todos os recursos internos nem liberação para produção.

**Evidência desta ampliação:** builds de API e Web aprovados; 109 testes direcionados da API em sete suítes, 443 testes Web e três cenários Chromium com API controlada aprovados. Os cenários de navegador cobrem restrição do aluno, operações confirmadas de administração, atualização do nome da organização e recuperação de erro do servidor. Não comprovam autenticação JWT completa nem concorrência real de licenças no PostgreSQL. O Docker não respondeu nesta etapa; a integração com banco e serviços reais continua pendente.

## Pipeline de IA e conhecimento — implementação posterior

Os seis itens solicitados foram implementados no worktree, sem alterar produção:

| Item | Resultado |
| --- | --- |
| Filas e disponibilidade | IDs de geração/pesquisa compatíveis com BullMQ; retry real de jobs falhos; disponibilidade usa a configuração efetiva do gateway, não apenas a existência do objeto injetado. |
| Consulta compartilhada | Chat normal, streaming e geração usam `KnowledgeService.approvedContext`: somente lições aprovadas e versões ativas de entradas ativas, com resumos limitados e proveniência. As duas modalidades de chat exibem as citações. |
| Acervo real | Cinco resumos autorais Python versionados e aprovados no banco e nos arquivos. Autoria assistida por IA, revisão técnica automatizada e autorização explícita do operador estão registradas; **não houve revisão pedagógica humana**. Não foram inventadas fontes do Google Drive. |
| Gate Piston | Aprovação/materialização e publicação do catálogo exigem referência aprovada em testes públicos e ocultos e código inicial reprovado como controle negativo. Testes tautológicos, erro do runner e resultado inconclusivo bloqueiam a publicação. Não há execução local de código de aluno. |
| Catálogo versionado | Snapshots imutáveis, hash canônico, versão explícita, proteção contra concorrência, cursos novos por revisão e auditoria transacional. Aprovação materializa em rascunho; publicação do catálogo é separada e reconfere o conteúdo sob locks. Atividades materializadas não podem ser alteradas; correções exigem nova revisão. |
| Estado e orçamento | Planos/revisões e reservas do pipeline no PostgreSQL. Reserva atômica por tentativa HTTP, incluindo retries e sumarização, com resultado persistido. Falha do banco bloqueia chamadas; não reinicia contador nem usa orçamento operacional em arquivo. |

### Operação local e revisão administrativa

Foram aplicadas 55 migrations somente no banco local isolado `nexus_local`, incluindo `20261210000000_content_pipeline_transactions`. O bootstrap `node scripts/local-services.mjs up` usa `.env.local` ignorado pelo Git, portas locais e projeto Compose próprio. O Piston local usa timeout de 5 segundos; o build Portugol normaliza CRLF. Não reutilizar essa topologia como comprovação de isolamento de produção.

API, Web, PostgreSQL, Redis, Gitea e Piston ficaram saudáveis no Compose local durante a verificação. Em nova consulta posterior, o daemon Docker estava indisponível e os serviços não puderam ser acessados. Para retomá-los, iniciar o Docker Desktop e executar `node scripts\local-services.mjs up`, que também recompila a interface mais recente. Endereços: Web `http://localhost:3001`, API `http://localhost:3000` e Gitea `http://localhost:3030`; credenciais somente em `.env.local`. Corrigida a exportação concorrente da mesma imagem: o serviço de migrations reutiliza a imagem da API, sem um segundo build com a mesma tag.

Após compilar a API, o caminho reproduzível do acervo é:

```powershell
pnpm --filter @plataforma/api build
node scripts\python-pipeline.mjs validate
node scripts\python-pipeline.mjs import
node scripts\python-pipeline.mjs approve --acknowledge-automated-review
```

`import` mantém os snapshots em draft; `approve` exige a confirmação explícita acima e só aceita o ambiente local marcado pelo setup. A publicação local foi autorizada e executada: **cinco cursos, 15 atividades e cinco resumos aprovados**. Referências e controles negativos foram executados no Piston real, com 26 testes públicos e 45 ocultos nas referências.

Na aba Conhecimento, o administrador abre **Ver revisão** para examinar payload, relatório e hash antes de aprovar a versão. A interface distingue materialização de publicação e permite tentar novamente uma geração falha. Os endpoints administrativos permitem consultar revisão, importar snapshot e aprovar com `{ version, contentHash }`; referências e testes ocultos permanecem restritos ao administrador. Para corrigir snapshot já salvo, importe uma nova versão, não altere o curso materializado.

O botão **Preparar nova versão** copia o snapshot revisado para um editor JSON com a versão seguinte; a importação cria um novo draft, que precisa ser aberto e aprovado separadamente. Uma trilha publicada precisa ser despublicada antes de substituir uma etapa; a publicação posterior reexecuta os gates.

`PIPELINE_LLM_DAILY_CAP` configura o limite diário UTC compartilhado das chamadas `knowledge-*` (padrão 200; zero bloqueia). Cada tentativa real consome uma reserva, mesmo quando o provedor falha. A cota do aluno é independente. Os helpers legados de orçamento em arquivo não são fonte operacional; o helper externo de sumarização foi bloqueado para não contornar o gateway.

### Evidências e limites restantes

- Build da API e verificação de tipos da Web aprovados; testes direcionados cobrem orçamento do gateway, retries dos dois provedores, cancelamento de streaming, recuperação compartilhada e bloqueio de drafts com versão ativa.
- Integração real PostgreSQL/Piston aprovada em dois cenários: exatamente três reservas aceitas em 12 chamadas concorrentes; referência inválida bloqueada, snapshot/hash imutáveis, aprovação concorrente idempotente, publicação e bloqueio de edição verificados.
- Validação do acervo aprovada em 11 gates; nove testes de extração/matching aprovados. Nenhuma chamada paga a LLM externo foi necessária para preparar/publicar este acervo.
- Verificação HTTP real aprovada: login com cookies HttpOnly, rejeição de acesso anônimo e Bearer aos endpoints administrativos, orçamento PostgreSQL, consulta de revisão/hash, catálogo Python e página Web. Reaprovar o acervo não duplicou cursos, revisões ou auditoria. Token e organização do Gitea foram consultados com sucesso; push e webhook completos ainda não foram exercitados nesta etapa.
- O fluxo de revisão, recusa de JSON inválido, importação da próxima versão e aprovação por versão/hash foi exercitado no Chromium com API simulada. Essa verificação de interface não substitui a integração real de publicação no PostgreSQL e Piston.
- Os 18 testes de compatibilidade dos scripts incrementais passaram com `PYTHONUTF8=1` no Windows. Sem essa configuração, o verificador legado de sintaxe falha ao ler comentários acentuados pelo stdin; o acervo publicado foi validado separadamente no Piston real.
- Permanecem pendentes: revisão pedagógica humana, operação real com o provedor LLM escolhido, revisão mais ampla das fontes e evidências externas de produção. A recuperação continua lexical, não vetorial; documentos de pesquisa ainda usam arquivos. Esses limites não invalidam o orçamento e o estado transacionais do pipeline, mas impedem anunciar todo o subsistema como migrado para banco.
- Não houve deploy, migration ou aprovação jurídica em produção. A nota histórica e os bloqueios externos deste documento não foram automaticamente substituídos por uma nova certificação de prontidão.

### Busca de conhecimento: correção posterior

O adaptador PostgreSQL classifica lições aprovadas e versões atuais ativas por relevância antes de limitar os resultados; os empates têm ordem estável. A seleção explícita `KNOWLEDGE_STORE=db` exige Prisma. Falhas de consulta são registradas e propagadas, inclusive na geração de trilhas, sem fingir que o acervo está vazio.

Na tutora, uma falha na consulta de conhecimento produz resposta heurística identificada como tal, com motivo `knowledge-unavailable`, sem chamada ao provedor. O aviso também é preservado no texto salvo do chat e das dicas. Pedidos de conteúdo integral continuam sendo recusados e informam que a consulta está indisponível, sem consumir uma dica. Arquivos inválidos ou ilegíveis deixam de ser ignorados silenciosamente.

Os testes direcionados simulam essas falhas e a consulta foi executada com Prisma contra PostgreSQL embarcado PGlite. Isso não comprova desempenho com o acervo real, nem substitui o teste opt-in em servidor PostgreSQL, a verificação de falhas com serviços reais ou a validação de produção. Proveniência estruturada de dicas e mensagens históricas anteriores não é retroativa.

### PostgreSQL e integração contínua

Em PostgreSQL 16 portátil e isolado, as 55 migrations foram aplicadas e os testes de busca e orçamento passaram nas tabelas migradas. Foram exercitados rollback, 12 reservas concorrentes com limite de três, reabertura do serviço e persistência do resultado. O CI foi configurado para executar esses testes em um banco PostgreSQL separado; o workflow alterado ainda não foi executado no GitHub. Isso não comprova desempenho, Piston no CI ou prontidão do ambiente de produção.
