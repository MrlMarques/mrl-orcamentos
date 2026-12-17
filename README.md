# 🧾 MRL Orçamentos — Orçamentos profissionais pelo WhatsApp

![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-f5c518)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-no%20ar-0a0a0c)
![Google Sheets](https://img.shields.io/badge/banco-Google%20Sheets-34a853)
![Apps Script](https://img.shields.io/badge/ponte-Apps%20Script-4285f4)

> Crie orçamentos profissionais em minutos, envie pelo WhatsApp e acompanhe a aprovação do cliente em um só lugar.

🔗 **Demonstração:** https://mrlmarques.github.io/mrl-orcamentos/
*(o link entra no ar assim que o GitHub Pages for ativado neste repositório)*

## Visão geral

O **MRL Orçamentos** é a ferramenta comercial da **MRL Marques** para montar propostas sem mandar preço solto no WhatsApp. Você preenche os dados do cliente, escolhe os itens do catálogo ou digita itens manuais, o sistema calcula tudo, gera uma prévia profissional e envia pelo WhatsApp. O cliente abre o link, confere e aprova — e o status muda no seu painel.

Serve para a própria MRL Marques e pode ser adaptado para oficinas, salões, pet shops, lojas, gráficas, marcenarias e prestadores de serviço em geral.

## Dois modos de uso

| | Demonstração pública | Modo real |
|---|---|---|
| Acesso | Sem senha, botão **Ver demonstração** | Tela de senha |
| Dados | Fictícios, isolados no navegador do visitante (`localStorage`) | Reais, guardados na planilha Google |
| Para quem | Mostrar o produto no portfólio | Trabalhar no dia a dia |
| Toca na planilha? | **Nunca** | Sim, lê e grava via Apps Script |

Enquanto a URL da planilha não for configurada, a tela inicial mostra apenas a demonstração e avisa que o modo real aguarda configuração.

## Funcionalidades

- **Painel** — orçamentos no mês, valor orçado, valor aprovado, taxa de aprovação e aguardando resposta
- **Lista de orçamentos** — busca por cliente, número ou serviço e filtro por status: Rascunho, Enviado, Visualizado, Aprovado, Ajuste solicitado, Recusado, Vencido e Cancelado
- **Criar e editar** — dados do cliente com máscara de WhatsApp, título do projeto, prazo e validade
- **Itens** — do catálogo de serviços ou manuais, com quantidade, valor unitário e subtotal automático
- **Valores** — desconto em % ou R$, entrada com atalho de 50%, saldo, parcelamento e forma de pagamento, tudo calculado na hora
- **Condições** — observações, itens inclusos e não inclusos
- **Prévia profissional** — o orçamento do jeito que o cliente recebe, com identidade MRL Marques
- **Enviar pelo WhatsApp** — abre a conversa do cliente com a mensagem pronta (no modo real, com o link de aprovação)
- **Página do cliente** — link próprio por orçamento, sem senha, com botões **Aprovar**, **Solicitar ajuste** e **Recusar**; a resposta atualiza o status e o histórico
- **Clientes** — histórico e totais orçados/aprovados por cliente
- **Catálogo de serviços** — preços sugeridos prontos para usar e cadastro de novos serviços
- **Duplicar, excluir e imprimir/PDF** em folha A4 limpa
- **PWA instalável** — funciona no celular como aplicativo, com navegação inferior e campos que não disparam zoom no iPhone

## Como funciona o fluxo

1. Você entra com a senha (ou na demonstração, sem senha).
2. Escolhe um cliente ou cadastra um novo.
3. Monta o orçamento com itens do catálogo ou manuais.
4. Informa desconto, entrada, pagamento, prazo e validade — os totais calculam sozinhos.
5. Confere a prévia profissional.
6. Toca em **Enviar pelo WhatsApp**: a conversa do cliente abre com a mensagem e o link prontos, e você confirma o envio.
7. O cliente abre o link, confere os itens e toca em **Aprovar orçamento** ou **Solicitar ajuste**.
8. O status e o histórico são atualizados no painel e na planilha.

> No WhatsApp comum, o sistema abre a conversa com a mensagem pronta e você confirma o envio. Envio totalmente automático exigiria a API oficial paga do WhatsApp.

## Arquitetura

```mermaid
flowchart LR
    A[PWA no GitHub Pages] -->|senha + dados| B[Apps Script]
    B --> C[(Planilha Google)]
    A -->|link com token| D[Página do cliente]
    D -->|aprovar / ajuste / recusar| B
    A -->|mensagem pronta| E[WhatsApp do cliente]
```

- **PWA no GitHub Pages** — telas do sistema e página pública do orçamento, sem servidor próprio
- **Google Sheets** — banco de dados, com uma aba para cada parte do sistema
- **Apps Script** — a ponte entre o PWA e a planilha, com trava de gravação (`LockService`)
- **Senha do painel** guardada somente nas propriedades do Apps Script (`SENHA_ORCAMENTOS`), nunca no código do site
- **Token público** longo e diferente para cada orçamento: o cliente só enxerga o orçamento dele, sem acesso ao painel nem a outros clientes
- Orçamento aprovado, recusado ou vencido não aceita nova resposta pelo link

Para um cliente pagante, a planilha e o Apps Script ficam **na conta Google do próprio cliente** — os dados são dele, no Drive dele.

### Banco de dados (abas da planilha)

| Aba | O que guarda |
|---|---|
| `Clientes` | Nome, empresa, WhatsApp, e-mail e cidade |
| `Servicos` | Catálogo com descrição e preço sugerido |
| `Orcamentos` | Número, cliente, título, status, valores, condições, token público e datas |
| `ItensOrcamento` | Itens de cada orçamento, com quantidade e valores |
| `Historico` | Cada evento: criado, enviado, visualizado, aprovado, ajuste, recusado, vencido |

## Como ativar o modo real (passo a passo)

1. Crie uma planilha Google nova, por exemplo **“MRL Marques — Banco de Dados de Orçamentos”**.
2. Na planilha, abra **Extensões → Apps Script**, apague o conteúdo e cole o arquivo [`apps-script/Codigo.gs`](apps-script/Codigo.gs) inteiro. Salve.
3. Execute a função **`prepararPlanilha()`** uma vez e autorize quando o Google pedir. Ela cria as abas e o catálogo inicial.
4. Em **Configurações do projeto → Propriedades do script**, crie a propriedade **`SENHA_ORCAMENTOS`** com a senha de acesso ao painel.
5. Clique em **Implantar → Nova implantação → App da web**, com **Executar como: Eu** e **Quem pode acessar: Qualquer pessoa**.
6. Copie a URL terminada em **`/exec`** e configure em **`URL_PLANILHA`**, no topo do [`js/app.js`](js/app.js).
7. Publique a alteração. A tela inicial passa a oferecer a entrada com senha, e tudo o que for cadastrado fica guardado na planilha.

**Atualizações futuras do Apps Script:** cole o código novo, salve e implante como **nova versão da implantação existente** — a URL `/exec` continua a mesma. Só rode `prepararPlanilha()` de novo se surgirem abas ou colunas novas.

## Estrutura de pastas

```
mrl-orcamentos/
├── index.html          # página do sistema (layout e estilos)
├── js/
│   └── app.js          # lógica: painel, orçamentos, clientes, catálogo
├── manifest.json       # instalação como aplicativo (PWA)
├── sw.js               # cache para abrir rápido e funcionar offline
├── icon.svg            # ícone MRL Marques
└── apps-script/
    └── Codigo.gs       # ponte com a planilha Google (modo real)
```

## Tecnologias

- HTML, CSS e JavaScript puro, sem dependências externas
- PWA instalável com service worker e cache versionado
- Google Sheets como banco de dados
- Google Apps Script como ponte segura
- GitHub Pages para publicação

## Como personalizar para um cliente

- **Nome, cores e WhatsApp** — identidade visual no `index.html` e constantes no topo do `js/app.js`
- **Catálogo próprio** — serviços e preços do segmento do cliente, na aba `Servicos` da planilha dele
- **Condições padrão** — entrada, prazo, validade e textos de inclusos/não inclusos por orçamento
- **Planilha na conta do cliente** — cada negócio com os próprios dados, separados dos demais

## Autor

Projeto desenvolvido por **Murilo Marques (MRL Marques)** — sistemas e automações para pequenos negócios: agendamento, gerenciamento, catálogos e orçamentos.

📱 WhatsApp: **(12) 99142-1077**
