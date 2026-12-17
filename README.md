<p align="center">
  <img src="assets/readme-logo-hexagonal.jpg" alt="MRL Marques — elemento hexagonal de conectores" width="420">
</p>

# 🧾 MRL Orçamentos — Orçamentos profissionais pelo WhatsApp

![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-f5c518)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-no%20ar-0a0a0c)
![Google Sheets](https://img.shields.io/badge/banco-Google%20Sheets-34a853)
![Apps Script](https://img.shields.io/badge/ponte-Apps%20Script-4285f4)

> Crie orçamentos profissionais em minutos e envie o PDF pelo WhatsApp.

🔗 **Sistema (acesso com senha):** https://mrlmarques.github.io/mrl-orcamentos/

👀 **Demonstração interativa:** fica no [site portfólio MRL Marques](https://muse.ai/s/portfolio-mrl-marques-jf77wrxrxukx0xh/FIQFmZncf2d3_WGMWNo-LaRCO5wogWYDCf56v2EsYZ0), com dados fictícios para testar sem senha. Este repositório é o sistema real, usado no dia a dia.

## Visão geral

O **MRL Orçamentos** é a ferramenta comercial da **MRL Marques** para montar propostas sem mandar preço solto no WhatsApp. Você preenche os dados do cliente, escolhe os itens do catálogo ou digita itens manuais, o sistema calcula tudo, gera uma prévia profissional e envia o orçamento em PDF pelo WhatsApp — sem link de aprovação na mensagem.

Serve para a própria MRL Marques e pode ser adaptado para oficinas, salões, pet shops, lojas, gráficas, marcenarias e prestadores de serviço em geral.

## Acesso e demonstração

Este projeto é o **sistema real**: quem abre o link cai na tela de senha e só entra com a senha guardada nas propriedades do Apps Script. Os dados ficam na planilha Google e são lidos e gravados pela ponte em Apps Script.

A **demonstração interativa**, com dados fictícios e sem senha, fica no [site portfólio MRL Marques](https://muse.ai/s/portfolio-mrl-marques-jf77wrxrxukx0xh/FIQFmZncf2d3_WGMWNo-LaRCO5wogWYDCf56v2EsYZ0) — é lá que o visitante testa o produto. Nada da demonstração toca nesta planilha.

Enquanto a URL da planilha não for configurada, a tela de acesso avisa que a planilha ainda não foi ligada e não libera a entrada.

## Funcionalidades

- **Painel** — orçamentos no mês, valor orçado, valor aprovado, taxa de aprovação e aguardando resposta
- **Lista de orçamentos** — busca por cliente, número ou serviço e filtro por status: Rascunho, Enviado, Visualizado, Aprovado, Ajuste solicitado, Recusado, Vencido e Cancelado
- **Criar e editar** — dados do cliente com máscara de WhatsApp, título do projeto, prazo e validade
- **Itens** — do catálogo de serviços ou manuais, com quantidade, valor unitário e subtotal automático
- **Valores** — desconto em % ou R$, entrada com atalho de 50%, saldo, parcelamento e forma de pagamento, tudo calculado na hora
- **Condições** — observações, itens inclusos e não inclusos
- **Prévia profissional** — o orçamento do jeito que o cliente recebe, com identidade MRL Marques
- **Enviar PDF pelo WhatsApp** — gera um PDF A4 com a identidade MRL Marques e uma mensagem curta de acompanhamento, sem link. No celular, a folha de compartilhamento permite escolher o WhatsApp e enviar o PDF anexado; se o compartilhamento não estiver disponível, o PDF é baixado e a conversa do cliente abre para anexar o arquivo
- **Clientes** — histórico e totais orçados/aprovados por cliente
- **Catálogo de serviços** — preços sugeridos prontos para usar e cadastro de novos serviços
- **Duplicar e excluir** orçamentos
- **Imprimir / PDF** — gera o mesmo PDF A4 e abre em nova aba para imprimir ou salvar pelo visualizador (ideal no iPhone/PWA); se o popup for bloqueado, baixa o arquivo automaticamente
- **PWA instalável** — funciona no celular como aplicativo, com navegação inferior e campos que não disparam zoom no iPhone

## Como funciona o fluxo

1. Você entra com a senha de acesso.
2. Escolhe um cliente ou cadastra um novo.
3. Monta o orçamento com itens do catálogo ou manuais.
4. Informa desconto, entrada, pagamento, prazo e validade — os totais calculam sozinhos.
5. Confere a prévia profissional.
6. Toca em **Enviar PDF pelo WhatsApp**: o sistema gera o PDF do orçamento, sem link de aprovação.
7. No celular, escolha o **WhatsApp** na folha de compartilhamento e o contato do cliente; o PDF vai anexado com uma mensagem curta. Se o compartilhamento não estiver disponível, o PDF é baixado e a conversa abre para você anexar o arquivo.
8. Ao concluir o compartilhamento (ou o fallback de download + conversa), o orçamento é marcado como **Enviado** e o histórico registra **“Enviado pelo WhatsApp (PDF)”**. Cancelar a folha de compartilhamento não marca como enviado.

> No WhatsApp comum, quem confirma o envio é você: o sistema entrega o PDF pronto para compartilhar ou anexar. Envio totalmente automático exigiria a API oficial paga do WhatsApp.

## Arquitetura

```mermaid
flowchart LR
    A[PWA no GitHub Pages] -->|senha + dados| B[Apps Script]
    B --> C[(Planilha Google)]
    A -->|gera PDF A4| D[PDF do orçamento]
    D -->|compartilhar ou anexar| E[WhatsApp do cliente]
```

- **PWA no GitHub Pages** — telas do sistema e geração do PDF no próprio navegador, sem servidor próprio e sem biblioteca externa de PDF
- **Google Sheets** — banco de dados, com uma aba para cada parte do sistema
- **Apps Script** — a ponte entre o PWA e a planilha, com trava de gravação (`LockService`)
- **Senha do painel** guardada somente nas propriedades do Apps Script (`SENHA_ORCAMENTOS`), nunca no código do site

Para um cliente pagante, a planilha e o Apps Script ficam **na conta Google do próprio cliente** — os dados são dele, no Drive dele.

### Banco de dados (abas da planilha)

| Aba | O que guarda |
|---|---|
| `Clientes` | Nome, empresa, WhatsApp, e-mail e cidade |
| `Servicos` | Catálogo com descrição e preço sugerido |
| `Orcamentos` | Número, cliente, título, status, valores, condições e datas |
| `ItensOrcamento` | Itens de cada orçamento, com quantidade e valores |
| `Historico` | Cada evento: criado, enviado pelo WhatsApp (PDF), editado e mudanças de status |

## Como ligar a planilha (passo a passo)

1. Crie uma planilha Google nova, por exemplo **“MRL Marques — Banco de Dados de Orçamentos”**.
2. Na planilha, abra **Extensões → Apps Script**, apague o conteúdo e cole o arquivo [`apps-script/Codigo.gs`](apps-script/Codigo.gs) inteiro. Salve.
3. Execute a função **`prepararPlanilha()`** uma vez e autorize quando o Google pedir. Ela cria as abas e o catálogo inicial.
4. Em **Configurações do projeto → Propriedades do script**, crie a propriedade **`SENHA_ORCAMENTOS`** com a senha de acesso ao painel.
5. Clique em **Implantar → Nova implantação → App da web**, com **Executar como: Eu** e **Quem pode acessar: Qualquer pessoa**.
6. Copie a URL terminada em **`/exec`** e configure em **`URL_PLANILHA`**, no topo do [`js/app.js`](js/app.js).
7. Publique a alteração. A tela de acesso passa a aceitar a senha, e tudo o que for cadastrado fica guardado na planilha.

**Atualizações futuras do Apps Script:** cole o código novo, salve e implante como **nova versão da implantação existente** — a URL `/exec` continua a mesma. Só rode `prepararPlanilha()` de novo se surgirem abas ou colunas novas.

## Estrutura de pastas

```
mrl-orcamentos/
├── index.html          # página do sistema (layout e estilos)
├── js/
│   └── app.js          # lógica: painel, orçamentos, clientes, catálogo e PDF
├── manifest.json       # instalação como aplicativo (PWA)
├── sw.js               # cache para abrir rápido e funcionar offline
├── icon.svg            # ícone MRL Marques
└── apps-script/
    └── Codigo.gs       # ponte com a planilha Google
```

## Tecnologias

- HTML, CSS e JavaScript puro, sem dependências externas — inclusive a geração do PDF, feita no navegador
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

Projeto desenvolvido por **Murilo Marques (MRL Marques)** — sistemas sob medida para a sua empresa: agendamento, gerenciamento, catálogos e orçamentos.

📱 WhatsApp: **(12) 99142-1077**
