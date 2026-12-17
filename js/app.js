// ============================================================
// MRL Orçamentos — vitrine demonstrativa (dados fictícios)
// Tudo fica no localStorage do visitante. Nenhum dado real,
// nenhum servidor. A versão real usa Google Sheets + Apps
// Script na conta do cliente (ver apps-script/Codigo.gs).
// ============================================================

const CHAVE_STORAGE = 'mrlOrcamentosDemoV1';
const WHATSAPP_MRL = '5512991421077';

// URL do Apps Script publicado como app da web (termina em /exec).
// TODO: preencher com a URL enviada após implantar o apps-script/Codigo.gs
// na planilha. Enquanto estiver vazia, só o modo demonstração fica disponível.
const URL_PLANILHA = 'https://script.google.com/macros/s/AKfycbzVC1x3LI9b3rBN0nZKkaNtT-kte2JTV9fFgHEyRwmeNkWKhD8sbAecNGbBgdi76boDgg/exec';

let modo = 'demo';        // 'demo' (localStorage) | 'real' (planilha Google)
let senhaAtual = '';      // só em memória, nunca gravada no navegador

const STATUS = [
  'Rascunho', 'Enviado', 'Visualizado', 'Aprovado',
  'Ajuste solicitado', 'Recusado', 'Vencido', 'Cancelado'
];
const CLASSE_STATUS = {
  'Rascunho': 'st-rascunho', 'Enviado': 'st-enviado', 'Visualizado': 'st-visualizado',
  'Aprovado': 'st-aprovado', 'Ajuste solicitado': 'st-ajuste', 'Recusado': 'st-recusado',
  'Vencido': 'st-vencido', 'Cancelado': 'st-cancelado'
};

// ---------- utilidades ----------
const $ = (sel) => document.querySelector(sel);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const moeda = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const soDigitos = (t) => String(t || '').replace(/\D/g, '');
const hojeISO = () => new Date().toISOString().slice(0, 10);
function diasAtras(n) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function diasFrente(n) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function dataBR(iso) {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
function mascaraTelefone(valor) {
  const n = soDigitos(valor).slice(0, 11);
  if (n.length > 6) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  if (n.length > 2) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length > 0) return `(${n}`;
  return '';
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('mostrar');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('mostrar'), 3200);
}

// ---------- dados fictícios (seed) ----------
function seed() {
  const servicos = [
    { id: 'srv-1', nome: 'Sistema de agendamento', descricao: 'Página de agendamento online com painel da equipe e confirmação pelo WhatsApp.', preco: 1497 },
    { id: 'srv-2', nome: 'Sistema de gerenciamento', descricao: 'Clientes, pedidos, estoque e relatórios de vendas em um só lugar.', preco: 2497 },
    { id: 'srv-3', nome: 'Catálogo online', descricao: 'Vitrine de produtos com pedidos direto no WhatsApp da loja.', preco: 997 },
    { id: 'srv-4', nome: 'Automação de planilhas', descricao: 'Planilhas Google trabalhando sozinhas: relatórios, avisos e organização automática.', preco: 797 },
    { id: 'srv-5', nome: 'Automação com n8n', descricao: 'Integração entre sistemas e mensagens automáticas para o seu negócio.', preco: 1197 },
    { id: 'srv-6', nome: 'Aplicativo PWA', descricao: 'App instalável no celular, sem loja de aplicativos, com a identidade da sua marca.', preco: 1797 },
    { id: 'srv-7', nome: 'Suporte mensal', descricao: 'Suporte e pequenas melhorias todo mês, sem preocupação.', preco: 99 },
    { id: 'srv-8', nome: 'Personalização adicional', descricao: 'Ajustes e funcionalidades sob medida para a sua operação.', preco: 497 }
  ];
  const clientes = [
    { id: 'cli-1', nome: 'Mariana Costa (exemplo)', empresa: 'Studio Bella Hair', whatsapp: '(12) 98888-1001', email: 'contato@studiobella.example', cidade: 'São José dos Campos' },
    { id: 'cli-2', nome: 'Roberto Almeida (exemplo)', empresa: 'Oficina do Roberto', whatsapp: '(12) 98888-1002', email: 'roberto@oficina.example', cidade: 'Taubaté' },
    { id: 'cli-3', nome: 'Fernanda Lima (exemplo)', empresa: 'Pet Shop AuAu', whatsapp: '(12) 98888-1003', email: 'fernanda@petauau.example', cidade: 'Jacareí' },
    { id: 'cli-4', nome: 'Carlos Mendes (exemplo)', empresa: 'Loja Mendes Variedades', whatsapp: '(12) 98888-1004', email: 'carlos@mendes.example', cidade: 'São José dos Campos' },
    { id: 'cli-5', nome: 'Juliana Prado (exemplo)', empresa: 'Clínica Prado', whatsapp: '(12) 98888-1005', email: 'juliana@clinicaprado.example', cidade: 'Caçapava' },
    { id: 'cli-6', nome: 'Diego Santos (exemplo)', empresa: 'DS Barbearia', whatsapp: '(12) 98888-1006', email: 'diego@dsbarbearia.example', cidade: 'Pindamonhangaba' }
  ];
  const item = (descricao, detalhes, quantidade, valorUnitario) => ({ descricao, detalhes, quantidade, valorUnitario });
  const hist = (...eventos) => eventos.map(([dias, evento, detalhes]) => ({
    data: diasAtras(dias), evento, detalhes: detalhes || ''
  }));
  const orcamentos = [
    {
      id: 'orc-1', numero: 'ORC-2026-001', clienteId: 'cli-1', titulo: 'Sistema de agendamento do salão',
      status: 'Aprovado', criadoEm: diasAtras(12), validade: diasFrente(3), prazo: '10 dias úteis',
      itens: [item('Sistema de agendamento', 'Página da cliente + painel da equipe', 1, 1497), item('Suporte mensal', 'Primeiros 3 meses', 3, 99)],
      descontoTipo: '%', descontoValor: 10, entrada: 800, pagamento: 'Pix', parcelas: 2,
      observacoes: 'Entrada na aprovação e saldo na entrega.', inclusos: 'Treinamento da equipe e ajustes de layout.', naoInclusos: 'Domínio personalizado.',
      token: gerarToken(), historico: hist([12, 'Criado'], [12, 'Enviado pelo WhatsApp'], [11, 'Visualizado pelo cliente'], [10, 'Aprovado pelo cliente'])
    },
    {
      id: 'orc-2', numero: 'ORC-2026-002', clienteId: 'cli-2', titulo: 'Ordens de serviço da oficina',
      status: 'Enviado', criadoEm: diasAtras(2), validade: diasFrente(8), prazo: '15 dias úteis',
      itens: [item('Sistema de gerenciamento', 'Clientes, veículos e ordens de serviço', 1, 2497), item('Personalização adicional', 'Aprovação de orçamento por link', 1, 497)],
      descontoTipo: 'R$', descontoValor: 0, entrada: 1497, pagamento: 'Pix + cartão', parcelas: 3,
      observacoes: '', inclusos: 'Cadastro inicial de clientes.', naoInclusos: 'Emissão de nota fiscal.',
      token: gerarToken(), historico: hist([2, 'Criado'], [2, 'Enviado pelo WhatsApp'])
    },
    {
      id: 'orc-3', numero: 'ORC-2026-003', clienteId: 'cli-3', titulo: 'Agendamento de banho e tosa',
      status: 'Visualizado', criadoEm: diasAtras(4), validade: diasFrente(6), prazo: '7 dias úteis',
      itens: [item('Sistema de agendamento', 'Banho, tosa e lembrete pelo WhatsApp', 1, 1297)],
      descontoTipo: '%', descontoValor: 0, entrada: 648.5, pagamento: 'Pix', parcelas: 2,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([4, 'Criado'], [4, 'Enviado pelo WhatsApp'], [3, 'Visualizado pelo cliente'])
    },
    {
      id: 'orc-4', numero: 'ORC-2026-004', clienteId: 'cli-4', titulo: 'Catálogo online da loja',
      status: 'Ajuste solicitado', criadoEm: diasAtras(6), validade: diasFrente(4), prazo: '10 dias úteis',
      itens: [item('Catálogo online', 'Produtos com pedido no WhatsApp', 1, 997), item('Automação de planilhas', 'Controle de estoque na planilha', 1, 797)],
      descontoTipo: 'R$', descontoValor: 194, entrada: 800, pagamento: 'Cartão de crédito', parcelas: 4,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([6, 'Criado'], [6, 'Enviado pelo WhatsApp'], [5, 'Visualizado pelo cliente'], [5, 'Ajuste solicitado', 'Cliente pediu para incluir entrega programada.'])
    },
    {
      id: 'orc-5', numero: 'ORC-2026-005', clienteId: 'cli-5', titulo: 'Automação de lembretes da clínica',
      status: 'Rascunho', criadoEm: diasAtras(1), validade: diasFrente(14), prazo: '5 dias úteis',
      itens: [item('Automação com n8n', 'Lembrete de consulta no WhatsApp', 1, 1197)],
      descontoTipo: '%', descontoValor: 0, entrada: 0, pagamento: 'Pix', parcelas: 1,
      observacoes: 'Confirmar volume de mensagens antes de enviar.', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([1, 'Criado'])
    },
    {
      id: 'orc-6', numero: 'ORC-2026-006', clienteId: 'cli-6', titulo: 'App de agendamento da barbearia',
      status: 'Aprovado', criadoEm: diasAtras(20), validade: diasAtras(5), prazo: '12 dias úteis',
      itens: [item('Aplicativo PWA', 'Agendamento por barbeiro', 1, 1797)],
      descontoTipo: '%', descontoValor: 5, entrada: 853.58, pagamento: 'Pix', parcelas: 2,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([20, 'Criado'], [20, 'Enviado pelo WhatsApp'], [19, 'Aprovado pelo cliente'])
    },
    {
      id: 'orc-7', numero: 'ORC-2026-007', clienteId: 'cli-2', titulo: 'Relatório automático semanal',
      status: 'Recusado', criadoEm: diasAtras(25), validade: diasAtras(10), prazo: '3 dias úteis',
      itens: [item('Automação de planilhas', 'Resumo da semana por e-mail', 1, 797)],
      descontoTipo: '%', descontoValor: 0, entrada: 0, pagamento: 'Pix', parcelas: 1,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([25, 'Criado'], [25, 'Enviado pelo WhatsApp'], [23, 'Recusado pelo cliente', 'Vai deixar para o próximo trimestre.'])
    },
    {
      id: 'orc-8', numero: 'ORC-2026-008', clienteId: 'cli-3', titulo: 'Loja de rações com pedidos online',
      status: 'Vencido', criadoEm: diasAtras(40), validade: diasAtras(25), prazo: '10 dias úteis',
      itens: [item('Catálogo online', 'Rações e acessórios', 1, 997)],
      descontoTipo: '%', descontoValor: 0, entrada: 498.5, pagamento: 'Pix', parcelas: 2,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([40, 'Criado'], [40, 'Enviado pelo WhatsApp'], [25, 'Vencido sem resposta'])
    },
    {
      id: 'orc-9', numero: 'ORC-2026-009', clienteId: 'cli-1', titulo: 'Página de promoções do salão',
      status: 'Cancelado', criadoEm: diasAtras(30), validade: diasAtras(15), prazo: '5 dias úteis',
      itens: [item('Personalização adicional', 'Página de promoções sazonais', 1, 497)],
      descontoTipo: '%', descontoValor: 0, entrada: 0, pagamento: 'Pix', parcelas: 1,
      observacoes: '', inclusos: '', naoInclusos: '',
      token: gerarToken(), historico: hist([30, 'Criado'], [28, 'Cancelado', 'Cliente adiou a campanha.'])
    }
  ];
  return { clientes, servicos, orcamentos, seq: 10 };
}

// ---------- estado ----------
let estado;
try {
  estado = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || seed();
} catch (e) {
  estado = seed();
}
function salvar() {
  if (modo !== 'demo') return; // modo real grava na planilha via sincronizar()
  try { localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado)); } catch (e) { /* sem storage */ }
}

// ---------- ponte com a planilha (modo real) ----------
async function apiGet(params) {
  const url = `${URL_PLANILHA}?${new URLSearchParams(params)}`;
  const resp = await fetch(url);
  return resp.json();
}
async function sincronizar(acao, dados) {
  if (modo !== 'real' || !URL_PLANILHA) return;
  try {
    const resp = await fetch(URL_PLANILHA, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ chave: senhaAtual, acao }, dados || {}))
    });
    const r = await resp.json();
    if (!r.ok) toast('A planilha recusou a gravação: ' + (r.erro || 'erro desconhecido'));
  } catch (e) {
    toast('Sem conexão com a planilha. Confira a internet e tente de novo.');
  }
}
function mudarStatus(orc, status, evento, detalhes) {
  orc.status = status;
  registrar(orc, evento, detalhes);
  salvar();
  sincronizar('atualizarStatus', { id: orc.id, status, evento, detalhes: detalhes || '' });
}
function gerarToken() {
  const parte = () => Math.random().toString(36).slice(2, 10);
  return parte() + parte() + parte();
}
salvar();

let tela = 'acesso';           // painel | orcamentos | formulario | previa | cliente | clientes | catalogo
let orcamentoAtualId = null;   // orçamento aberto na prévia / visão do cliente
let editandoId = null;         // orçamento em edição (null = novo)
let filtroStatus = 'Todos';
let busca = '';
let rascunho = null;           // dados do formulário em edição

function clienteDe(orc) {
  return estado.clientes.find((c) => c.id === orc.clienteId) || { nome: 'Cliente', empresa: '', whatsapp: '' };
}
function calcular(orc) {
  const subtotal = (orc.itens || []).reduce((s, i) => s + Number(i.quantidade || 0) * Number(i.valorUnitario || 0), 0);
  let desconto = 0;
  if (orc.descontoTipo === '%') desconto = subtotal * Number(orc.descontoValor || 0) / 100;
  else desconto = Number(orc.descontoValor || 0);
  desconto = Math.min(desconto, subtotal);
  const total = Math.max(0, subtotal - desconto);
  const entrada = Math.min(Number(orc.entrada || 0), total);
  const saldo = Math.max(0, total - entrada);
  const parcelas = Math.max(1, Number(orc.parcelas || 1));
  return { subtotal, desconto, total, entrada, saldo, parcelas, valorParcela: saldo / parcelas };
}
function registrar(orc, evento, detalhes) {
  orc.historico = orc.historico || [];
  orc.historico.push({ data: hojeISO(), evento, detalhes: detalhes || '' });
}
function seloStatus(status) {
  return `<span class="status ${CLASSE_STATUS[status] || ''}">${esc(status)}</span>`;
}

// ---------- navegação ----------
const ABAS = [
  { id: 'painel', rotulo: 'Painel', icone: '📊' },
  { id: 'orcamentos', rotulo: 'Orçamentos', icone: '🧾' },
  { id: 'formulario', rotulo: 'Novo orçamento', icone: '➕' },
  { id: 'clientes', rotulo: 'Clientes', icone: '👥' },
  { id: 'catalogo', rotulo: 'Catálogo', icone: '🛠️' }
];
function desenharNav() {
  const ativo = ['previa', 'cliente'].includes(tela) ? 'orcamentos' : tela;
  $('#abas').innerHTML = ABAS.map((a) =>
    `<button class="aba ${ativo === a.id ? 'ativa' : ''}" data-aba="${a.id}">${a.icone} ${a.rotulo}</button>`).join('');
  $('#nav-inferior').innerHTML = ABAS.map((a) =>
    `<button class="${ativo === a.id ? 'ativa' : ''}" data-aba="${a.id}"><span class="ico">${a.icone}</span>${a.rotulo.replace(' orçamento', '')}</button>`).join('');
  document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.aba === 'formulario') abrirFormulario(null);
    else { tela = b.dataset.aba; renderizar(); }
    window.scrollTo({ top: 0 });
  }));
}
function renderizar() {
  desenharNav();
  const telas = {
    acesso: telaAcesso, publico: telaPublica, painel: telaPainel, orcamentos: telaOrcamentos, formulario: telaFormulario,
    previa: telaPrevia, cliente: telaCliente, clientes: telaClientes, catalogo: telaCatalogo
  };
  (telas[tela] || telaPainel)();
}

// ---------- painel ----------
function cartaoOrcamento(orc, comAcoes) {
  const cli = clienteDe(orc);
  const calc = calcular(orc);
  return `
  <article class="cartao-orc">
    <div class="linha1">
      <div>
        <div class="cliente">${esc(cli.nome)}</div>
        <div class="meta">${esc(orc.numero)} · ${esc(orc.titulo)}<br>
        Criado em ${dataBR(orc.criadoEm)} · válido até ${dataBR(orc.validade)}</div>
      </div>
      <div style="text-align:right">
        <div class="total">${moeda(calc.total)}</div>
        ${seloStatus(orc.status)}
      </div>
    </div>
    ${comAcoes ? `<div class="acoes">
      <button class="btn btn-primario" data-acao="previa" data-id="${orc.id}">Abrir</button>
      <button class="btn" data-acao="editar" data-id="${orc.id}">Editar</button>
      <button class="btn btn-whats" data-acao="whats" data-id="${orc.id}">Enviar pelo WhatsApp</button>
      <button class="btn" data-acao="cliente" data-id="${orc.id}">Ver como o cliente</button>
      <button class="btn" data-acao="duplicar" data-id="${orc.id}">Duplicar</button>
      <button class="btn" data-acao="imprimir" data-id="${orc.id}">Imprimir / PDF</button>
      <button class="btn btn-perigo" data-acao="excluir" data-id="${orc.id}">Excluir</button>
    </div>` : ''}
  </article>`;
}
function ligarAcoesOrcamento() {
  document.querySelectorAll('[data-acao]').forEach((b) => b.addEventListener('click', () => {
    const orc = estado.orcamentos.find((o) => o.id === b.dataset.id);
    if (!orc) return;
    const acao = b.dataset.acao;
    if (acao === 'previa') { orcamentoAtualId = orc.id; tela = 'previa'; renderizar(); }
    if (acao === 'editar') abrirFormulario(orc.id);
    if (acao === 'cliente') abrirVisaoCliente(orc.id);
    if (acao === 'whats') enviarWhatsApp(orc);
    if (acao === 'imprimir') imprimir(orc);
    if (acao === 'duplicar') {
      const copia = JSON.parse(JSON.stringify(orc));
      copia.id = 'orc-' + Date.now();
      copia.numero = novoNumero();
      copia.status = 'Rascunho';
      copia.criadoEm = hojeISO();
      copia.validade = diasFrente(15);
      copia.token = gerarToken();
      copia.historico = [{ data: hojeISO(), evento: 'Criado', detalhes: `Duplicado de ${orc.numero}.` }];
      estado.orcamentos.unshift(copia);
      salvar(); sincronizar('salvarOrcamento', { orcamento: copia, cliente: clienteDe(copia) }); toast(`Orçamento duplicado como ${copia.numero}.`); renderizar();
    }
    if (acao === 'excluir') {
      if (confirm(`Excluir o orçamento ${orc.numero} de ${clienteDe(orc).nome}?`)) {
        estado.orcamentos = estado.orcamentos.filter((o) => o.id !== orc.id);
        salvar(); sincronizar('excluirOrcamento', { id: orc.id }); toast('Orçamento excluído.'); tela = 'orcamentos'; renderizar();
      }
    }
  }));
}
function novoNumero() {
  const n = estado.seq++;
  return `ORC-${new Date().getFullYear()}-${String(n).padStart(3, '0')}`;
}

function telaPainel() {
  const mesAtual = hojeISO().slice(0, 7);
  const doMes = estado.orcamentos.filter((o) => String(o.criadoEm).slice(0, 7) === mesAtual);
  const valorOrcado = doMes.reduce((s, o) => s + calcular(o).total, 0);
  const aprovados = estado.orcamentos.filter((o) => o.status === 'Aprovado');
  const valorAprovado = aprovados.reduce((s, o) => s + calcular(o).total, 0);
  const decididos = estado.orcamentos.filter((o) => ['Aprovado', 'Recusado'].includes(o.status)).length;
  const taxa = decididos ? Math.round(aprovados.length / decididos * 100) : 0;
  const aguardando = estado.orcamentos.filter((o) => ['Enviado', 'Visualizado'].includes(o.status));
  const vencendo = estado.orcamentos.filter((o) =>
    ['Enviado', 'Visualizado', 'Ajuste solicitado'].includes(o.status) &&
    o.validade >= hojeISO() && o.validade <= diasFrente(7));
  const ultimos = [...estado.orcamentos].sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))).slice(0, 4);

  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Painel de <b>orçamentos</b></h2>
    <p class="subtitulo">Crie orçamentos profissionais em minutos, envie pelo WhatsApp e acompanhe a aprovação do cliente em um só lugar. Esta é uma demonstração com dados fictícios — pode testar à vontade.</p>
    <div class="grade-indicadores">
      <div class="indicador"><div class="rotulo">Orçamentos no mês</div><div class="valor">${doMes.length}</div><div class="detalhe">${estado.orcamentos.length} no total da demonstração</div></div>
      <div class="indicador"><div class="rotulo">Valor orçado no mês</div><div class="valor">${moeda(valorOrcado)}</div><div class="detalhe">soma dos orçamentos do mês</div></div>
      <div class="indicador"><div class="rotulo">Valor aprovado</div><div class="valor">${moeda(valorAprovado)}</div><div class="detalhe">${aprovados.length} orçamento(s) aprovado(s)</div></div>
      <div class="indicador"><div class="rotulo">Taxa de aprovação</div><div class="valor">${taxa}%</div><div class="detalhe">aprovados x recusados</div></div>
      <div class="indicador"><div class="rotulo">Aguardando resposta</div><div class="valor">${aguardando.length}</div><div class="detalhe">${vencendo.length} vencendo em até 7 dias</div></div>
    </div>
    <div class="bloco">
      <h3>⏳ Aguardando <b>aprovação</b></h3>
      ${aguardando.length ? aguardando.map((o) => cartaoOrcamento(o, true)).join('') : '<p class="vazio">Nenhum orçamento aguardando resposta.</p>'}
    </div>
    <div class="bloco">
      <h3>🕘 Últimos <b>orçamentos</b></h3>
      ${ultimos.map((o) => cartaoOrcamento(o, true)).join('')}
    </div>
    ${modo === 'demo' ? '<button class="btn btn-grande" id="btn-restaurar">↺ Restaurar demonstração</button>' : ''}`;
  ligarAcoesOrcamento();
  const btnRestaurar = $('#btn-restaurar');
  if (btnRestaurar) btnRestaurar.addEventListener('click', () => {
    if (confirm('Restaurar a demonstração para os dados fictícios originais?')) {
      estado = seed(); salvar(); tela = 'painel'; renderizar(); toast('Demonstração restaurada.');
    }
  });
}

// ---------- lista de orçamentos ----------
function telaOrcamentos() {
  const termo = busca.trim().toLowerCase();
  const lista = estado.orcamentos.filter((o) => {
    const cli = clienteDe(o);
    const bateBusca = !termo || [cli.nome, cli.empresa, o.numero, o.titulo,
      ...(o.itens || []).map((i) => i.descricao)].join(' ').toLowerCase().includes(termo);
    const bateStatus = filtroStatus === 'Todos' || o.status === filtroStatus;
    return bateBusca && bateStatus;
  });
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Meus <b>orçamentos</b></h2>
    <p class="subtitulo">${lista.length} orçamento(s) encontrado(s). Toque em Abrir para ver a prévia profissional.</p>
    <div class="filtros">
      <input id="f-busca" type="search" placeholder="Buscar por cliente, número ou serviço..." value="${esc(busca)}">
      <select id="f-status">
        <option ${filtroStatus === 'Todos' ? 'selected' : ''}>Todos</option>
        ${STATUS.map((s) => `<option ${filtroStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </div>
    ${lista.length ? lista.map((o) => cartaoOrcamento(o, true)).join('') : '<p class="vazio">Nenhum orçamento com esse filtro.</p>'}`;
  ligarAcoesOrcamento();
  $('#f-busca').addEventListener('input', (e) => {
    busca = e.target.value;
    const pos = e.target.selectionStart;
    telaOrcamentos();
    const campo = $('#f-busca'); campo.focus(); campo.setSelectionRange(pos, pos);
  });
  $('#f-status').addEventListener('change', (e) => { filtroStatus = e.target.value; telaOrcamentos(); });
}

// ---------- formulário ----------
function abrirFormulario(id, servicoId) {
  editandoId = id || null;
  if (id) {
    const orc = estado.orcamentos.find((o) => o.id === id);
    const cli = clienteDe(orc);
    rascunho = JSON.parse(JSON.stringify(orc));
    rascunho.clienteNome = cli.nome; rascunho.clienteEmpresa = cli.empresa || '';
    rascunho.clienteWhats = cli.whatsapp || ''; rascunho.clienteEmail = cli.email || '';
    rascunho.clienteCidade = cli.cidade || '';
  } else {
    rascunho = {
      numero: '(automático)', titulo: '', status: 'Rascunho', criadoEm: hojeISO(),
      validade: diasFrente(15), prazo: '10 dias úteis', itens: [],
      descontoTipo: '%', descontoValor: 0, entrada: 0, pagamento: 'Pix', parcelas: 2,
      observacoes: '', inclusos: '', naoInclusos: '',
      clienteNome: '', clienteEmpresa: '', clienteWhats: '', clienteEmail: '', clienteCidade: ''
    };
    if (servicoId) {
      const srv = estado.servicos.find((s) => s.id === servicoId);
      if (srv) rascunho.itens.push({ descricao: srv.nome, detalhes: srv.descricao, quantidade: 1, valorUnitario: srv.preco });
    }
  }
  tela = 'formulario';
  renderizar();
  window.scrollTo({ top: 0 });
}
function lerFormulario() {
  const v = (id) => document.getElementById(id)?.value ?? '';
  rascunho.clienteNome = v('f-nome'); rascunho.clienteEmpresa = v('f-empresa');
  rascunho.clienteWhats = v('f-whats'); rascunho.clienteEmail = v('f-email');
  rascunho.clienteCidade = v('f-cidade'); rascunho.titulo = v('f-titulo');
  rascunho.validade = v('f-validade'); rascunho.prazo = v('f-prazo');
  rascunho.descontoTipo = v('f-desc-tipo'); rascunho.descontoValor = Number(v('f-desc-valor') || 0);
  rascunho.entrada = Number(v('f-entrada') || 0); rascunho.pagamento = v('f-pagamento');
  rascunho.parcelas = Number(v('f-parcelas') || 1); rascunho.observacoes = v('f-obs');
  rascunho.inclusos = v('f-inclusos'); rascunho.naoInclusos = v('f-nao-inclusos');
  rascunho.itens = [...document.querySelectorAll('.item-linha')].map((linha) => ({
    descricao: linha.querySelector('.i-desc').value,
    detalhes: linha.querySelector('.i-det').value,
    quantidade: Number(linha.querySelector('.i-qtd').value || 0),
    valorUnitario: Number(linha.querySelector('.i-valor').value || 0)
  }));
}
function atualizarResumo() {
  lerFormulario();
  const c = calcular(rascunho);
  $('#resumo').innerHTML = `
    <div class="linha"><span>Subtotal</span><span>${moeda(c.subtotal)}</span></div>
    <div class="linha"><span>Desconto</span><span>− ${moeda(c.desconto)}</span></div>
    <div class="linha total"><span>Total</span><span>${moeda(c.total)}</span></div>
    <div class="linha"><span>Entrada</span><span>${moeda(c.entrada)}</span></div>
    <div class="linha"><span>Saldo restante</span><span>${moeda(c.saldo)}${c.parcelas > 1 && c.saldo > 0 ? ` em ${c.parcelas}x de ${moeda(c.valorParcela)}` : ''}</span></div>`;
  document.querySelectorAll('.item-linha').forEach((linha, idx) => {
    const i = rascunho.itens[idx];
    const el = linha.querySelector('.i-subtotal');
    if (el && i) el.textContent = moeda(i.quantidade * i.valorUnitario);
  });
}
function telaFormulario() {
  const r = rascunho;
  const opcoesCatalogo = estado.servicos.map((s) =>
    `<option value="${s.id}">${esc(s.nome)} — ${moeda(s.preco)}</option>`).join('');
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">${editandoId ? 'Editar' : 'Novo'} <b>orçamento</b></h2>
    <p class="subtitulo">Número ${esc(r.numero)} · Preencha os dados do cliente e os itens. Os valores calculam sozinhos.</p>
    <form id="form-orc">
      <div class="bloco">
        <h3>👤 Dados do <b>cliente</b></h3>
        <div class="grade-2">
          <div class="campo"><label>Nome do cliente *</label><input id="f-nome" required value="${esc(r.clienteNome)}" placeholder="Ex.: Maria Silva"></div>
          <div class="campo"><label>Empresa</label><input id="f-empresa" value="${esc(r.clienteEmpresa)}" placeholder="Ex.: Studio Bella Hair"></div>
          <div class="campo"><label>WhatsApp *</label><input id="f-whats" required inputmode="numeric" maxlength="15" value="${esc(r.clienteWhats)}" placeholder="(12) 99999-9999"></div>
          <div class="campo"><label>E-mail</label><input id="f-email" type="email" value="${esc(r.clienteEmail)}" placeholder="cliente@email.com"></div>
          <div class="campo"><label>Cidade</label><input id="f-cidade" value="${esc(r.clienteCidade)}" placeholder="Ex.: São José dos Campos"></div>
          <div class="campo"><label>Título do projeto *</label><input id="f-titulo" required value="${esc(r.titulo)}" placeholder="Ex.: Sistema de agendamento do salão"></div>
        </div>
      </div>
      <div class="bloco">
        <h3>🧾 Itens do <b>orçamento</b></h3>
        <div class="filtros">
          <select id="f-catalogo"><option value="">Adicionar do catálogo MRL...</option>${opcoesCatalogo}</select>
          <button type="button" class="btn" id="btn-item-manual" style="flex:none">+ Item manual</button>
        </div>
        <div id="itens">
          ${r.itens.map((i, idx) => `
          <div class="item-linha">
            <div class="grade-2">
              <div class="campo"><label>Descrição</label><input class="i-desc" value="${esc(i.descricao)}"></div>
              <div class="campo"><label>Detalhes</label><input class="i-det" value="${esc(i.detalhes)}"></div>
            </div>
            <div class="grade-3">
              <div class="campo"><label>Quantidade</label><input class="i-qtd" type="number" min="0" step="1" value="${i.quantidade}"></div>
              <div class="campo"><label>Valor unitário (R$)</label><input class="i-valor" type="number" min="0" step="0.01" value="${i.valorUnitario}"></div>
              <div class="campo"><label>Subtotal</label><input class="i-subtotal" disabled value="${moeda(i.quantidade * i.valorUnitario)}"></div>
            </div>
            <button type="button" class="btn btn-perigo" data-remover="${idx}">Remover item</button>
          </div>`).join('') || '<p class="vazio">Nenhum item ainda. Adicione do catálogo ou um item manual.</p>'}
        </div>
      </div>
      <div class="bloco">
        <h3>💰 Valores e <b>condições</b></h3>
        <div class="grade-3">
          <div class="campo"><label>Desconto</label>
            <div style="display:flex;gap:8px">
              <select id="f-desc-tipo" style="width:84px;flex:none">
                <option ${r.descontoTipo === '%' ? 'selected' : ''}>%</option>
                <option ${r.descontoTipo === 'R$' ? 'selected' : ''}>R$</option>
              </select>
              <input id="f-desc-valor" type="number" min="0" step="0.01" value="${r.descontoValor}">
            </div>
          </div>
          <div class="campo"><label>Entrada (R$)</label>
            <div style="display:flex;gap:8px">
              <input id="f-entrada" type="number" min="0" step="0.01" value="${r.entrada}">
              <button type="button" class="btn" id="btn-entrada-50" style="flex:none">50%</button>
            </div>
          </div>
          <div class="campo"><label>Forma de pagamento</label>
            <select id="f-pagamento">
              ${['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro', 'Pix + cartão'].map((p) =>
                `<option ${r.pagamento === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="campo"><label>Parcelas do saldo</label><input id="f-parcelas" type="number" min="1" max="12" step="1" value="${r.parcelas}"></div>
          <div class="campo"><label>Prazo de entrega</label><input id="f-prazo" value="${esc(r.prazo)}" placeholder="Ex.: 10 dias úteis"></div>
          <div class="campo"><label>Validade do orçamento</label><input id="f-validade" type="date" value="${esc(r.validade)}"></div>
        </div>
        <div class="resumo-valores" id="resumo"></div>
        <div class="campo"><label>Observações e condições</label><textarea id="f-obs" rows="2" placeholder="Ex.: Entrada na aprovação e saldo na entrega.">${esc(r.observacoes)}</textarea></div>
        <div class="grade-2">
          <div class="campo"><label>Itens inclusos</label><textarea id="f-inclusos" rows="2">${esc(r.inclusos)}</textarea></div>
          <div class="campo"><label>Não inclusos</label><textarea id="f-nao-inclusos" rows="2">${esc(r.naoInclusos)}</textarea></div>
        </div>
      </div>
      <div class="acoes">
        <button type="submit" class="btn btn-primario btn-grande" style="flex:2">Salvar orçamento</button>
        <button type="button" class="btn btn-grande" id="btn-cancelar" style="flex:1">Cancelar</button>
      </div>
    </form>`;
  atualizarResumo();
  $('#f-whats').addEventListener('input', (e) => { e.target.value = mascaraTelefone(e.target.value); });
  document.querySelectorAll('#form-orc input, #form-orc select, #form-orc textarea')
    .forEach((el) => el.addEventListener('input', atualizarResumo));
  $('#f-catalogo').addEventListener('change', (e) => {
    if (!e.target.value) return;
    lerFormulario();
    const srv = estado.servicos.find((s) => s.id === e.target.value);
    rascunho.itens.push({ descricao: srv.nome, detalhes: srv.descricao, quantidade: 1, valorUnitario: srv.preco });
    telaFormulario();
  });
  $('#btn-item-manual').addEventListener('click', () => {
    lerFormulario();
    rascunho.itens.push({ descricao: '', detalhes: '', quantidade: 1, valorUnitario: 0 });
    telaFormulario();
  });
  document.querySelectorAll('[data-remover]').forEach((b) => b.addEventListener('click', () => {
    lerFormulario();
    rascunho.itens.splice(Number(b.dataset.remover), 1);
    telaFormulario();
  }));
  $('#btn-entrada-50').addEventListener('click', () => {
    lerFormulario();
    const c = calcular(rascunho);
    document.getElementById('f-entrada').value = (c.total / 2).toFixed(2);
    atualizarResumo();
  });
  $('#btn-cancelar').addEventListener('click', () => { tela = 'orcamentos'; renderizar(); });
  $('#form-orc').addEventListener('submit', (e) => {
    e.preventDefault();
    lerFormulario();
    if (!rascunho.itens.length || rascunho.itens.some((i) => !i.descricao.trim())) {
      toast('Adicione pelo menos um item com descrição.');
      return;
    }
    // cadastra/atualiza o cliente
    let cli = estado.clientes.find((c) => soDigitos(c.whatsapp) === soDigitos(rascunho.clienteWhats) && rascunho.clienteWhats);
    if (!cli) {
      cli = { id: 'cli-' + Date.now() };
      estado.clientes.push(cli);
    }
    Object.assign(cli, {
      nome: rascunho.clienteNome, empresa: rascunho.clienteEmpresa,
      whatsapp: rascunho.clienteWhats, email: rascunho.clienteEmail, cidade: rascunho.clienteCidade
    });
    const dados = {
      clienteId: cli.id, titulo: rascunho.titulo, validade: rascunho.validade, prazo: rascunho.prazo,
      itens: rascunho.itens, descontoTipo: rascunho.descontoTipo, descontoValor: rascunho.descontoValor,
      entrada: rascunho.entrada, pagamento: rascunho.pagamento, parcelas: rascunho.parcelas,
      observacoes: rascunho.observacoes, inclusos: rascunho.inclusos, naoInclusos: rascunho.naoInclusos
    };
    if (editandoId) {
      const orc = estado.orcamentos.find((o) => o.id === editandoId);
      Object.assign(orc, dados);
      registrar(orc, 'Editado');
      orcamentoAtualId = orc.id;
      toast(`Orçamento ${orc.numero} atualizado.`);
    } else {
      const orc = Object.assign({
        id: 'orc-' + Date.now(), numero: novoNumero(), status: 'Rascunho',
        criadoEm: hojeISO(), token: gerarToken(), historico: [{ data: hojeISO(), evento: 'Criado', detalhes: '' }]
      }, dados);
      estado.orcamentos.unshift(orc);
      orcamentoAtualId = orc.id;
      toast(`Orçamento ${orc.numero} criado.`);
    }
    salvar();
    sincronizar('salvarOrcamento', { orcamento: estado.orcamentos.find((o) => o.id === orcamentoAtualId), cliente: cli });
    tela = 'previa';
    renderizar();
    window.scrollTo({ top: 0 });
  });
}

// ---------- prévia / página do cliente ----------
function htmlPrevia(orc) {
  const cli = clienteDe(orc);
  const c = calcular(orc);
  return `
  <div class="previa">
    <div class="cab">
      <div>
        <div class="marca">MRL <b>Marques</b></div>
        <div>Sistemas e automações para pequenos negócios</div>
        <div>WhatsApp (12) 99142-1077</div>
      </div>
      <div style="text-align:right">
        <div><b>${esc(orc.numero)}</b></div>
        <div>Emitido em ${dataBR(orc.criadoEm)}</div>
        <div>Válido até <b>${dataBR(orc.validade)}</b></div>
      </div>
    </div>
    <p>Orçamento para <b>${esc(cli.nome)}</b>${cli.empresa ? ` · ${esc(cli.empresa)}` : ''}${cli.cidade ? ` · ${esc(cli.cidade)}` : ''}</p>
    <h3 style="margin-top:8px">${esc(orc.titulo)}</h3>
    <table>
      <thead><tr><th>Item</th><th class="num">Qtd.</th><th class="num">Valor</th><th class="num">Subtotal</th></tr></thead>
      <tbody>
        ${orc.itens.map((i) => `<tr>
          <td><b>${esc(i.descricao)}</b>${i.detalhes ? `<br><small>${esc(i.detalhes)}</small>` : ''}</td>
          <td class="num">${i.quantidade}</td>
          <td class="num">${moeda(i.valorUnitario)}</td>
          <td class="num">${moeda(i.quantidade * i.valorUnitario)}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="totais">
      <div class="linha"><span>Subtotal</span><span>${moeda(c.subtotal)}</span></div>
      ${c.desconto > 0 ? `<div class="linha"><span>Desconto</span><span>− ${moeda(c.desconto)}</span></div>` : ''}
      <div class="linha total"><span>Total</span><span>${moeda(c.total)}</span></div>
      ${c.entrada > 0 ? `<div class="linha"><span>Entrada</span><span>${moeda(c.entrada)}</span></div>` : ''}
      ${c.saldo > 0 ? `<div class="linha"><span>Saldo</span><span>${moeda(c.saldo)}${c.parcelas > 1 ? ` em ${c.parcelas}x de ${moeda(c.valorParcela)}` : ''}</span></div>` : ''}
    </div>
    <div class="condicoes">
      <b>Condições</b><br>
      Pagamento: ${esc(orc.pagamento)} · Prazo de entrega: ${esc(orc.prazo)} · Validade: ${dataBR(orc.validade)}
      ${orc.inclusos ? `<br><b>Incluso:</b> ${esc(orc.inclusos)}` : ''}
      ${orc.naoInclusos ? `<br><b>Não incluso:</b> ${esc(orc.naoInclusos)}` : ''}
      ${orc.observacoes ? `<br>${esc(orc.observacoes)}` : ''}
    </div>
  </div>`;
}
function orcAtual() {
  return estado.orcamentos.find((o) => o.id === orcamentoAtualId);
}
function telaPrevia() {
  const orc = orcAtual();
  if (!orc) { tela = 'orcamentos'; renderizar(); return; }
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Prévia do <b>orçamento</b> ${seloStatus(orc.status)}</h2>
    <p class="subtitulo">É assim que o cliente recebe. Envie pelo WhatsApp ou simule a visão dele.</p>
    ${htmlPrevia(orc)}
    <div class="acoes" style="justify-content:center;margin-top:18px">
      <button class="btn btn-whats btn-grande" style="width:auto" data-acao="whats" data-id="${orc.id}">Enviar pelo WhatsApp</button>
      <button class="btn btn-primario" data-acao="cliente" data-id="${orc.id}">Ver como o cliente</button>
      <button class="btn" data-acao="editar" data-id="${orc.id}">Editar</button>
      <button class="btn" data-acao="imprimir" data-id="${orc.id}">Imprimir / PDF</button>
      <button class="btn" id="btn-voltar">Voltar</button>
    </div>
    <div class="bloco" style="margin-top:18px">
      <h3>🕘 <b>Histórico</b></h3>
      <div class="historico">
        ${(orc.historico || []).map((h) => `${dataBR(h.data)} — <b>${esc(h.evento)}</b>${h.detalhes ? ` · ${esc(h.detalhes)}` : ''}`).join('<br>') || 'Sem eventos.'}
      </div>
    </div>`;
  ligarAcoesOrcamento();
  $('#btn-voltar').addEventListener('click', () => { tela = 'orcamentos'; renderizar(); });
}
function abrirVisaoCliente(id) {
  const orc = estado.orcamentos.find((o) => o.id === id);
  if (orc && orc.status === 'Enviado') {
    mudarStatus(orc, 'Visualizado', 'Visualizado pelo cliente');
  }
  orcamentoAtualId = id;
  tela = 'cliente';
  renderizar();
  window.scrollTo({ top: 0 });
}
function telaCliente() {
  const orc = orcAtual();
  if (!orc) { tela = 'orcamentos'; renderizar(); return; }
  const cli = clienteDe(orc);
  const encerrado = ['Aprovado', 'Recusado', 'Cancelado', 'Vencido'].includes(orc.status);
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Visão do <b>cliente</b></h2>
    <p class="subtitulo">Simulação da página que ${esc(cli.nome)} abre pelo link do WhatsApp. Status atual: ${seloStatus(orc.status)}</p>
    ${htmlPrevia(orc)}
    ${encerrado
      ? `<div class="bloco" style="margin-top:18px;text-align:center">
           <h3>${orc.status === 'Aprovado' ? '✅ Orçamento aprovado!' : 'Orçamento ' + esc(orc.status.toLowerCase())}</h3>
           <p class="subtitulo" style="margin:0">${orc.status === 'Aprovado' ? 'Obrigado pela confiança! A MRL Marques já foi avisada e entra em contato para começar.' : 'Qualquer dúvida, fale com a MRL Marques pelo WhatsApp (12) 99142-1077.'}</p>
         </div>`
      : `<div class="bloco" style="margin-top:18px">
           <div class="campo"><label>Quer pedir algum ajuste? Escreva aqui (opcional)</label>
             <textarea id="c-ajuste" rows="2" placeholder="Ex.: Dá para parcelar o saldo em mais vezes?"></textarea></div>
           <div class="acoes">
             <button class="btn btn-whats btn-grande" style="flex:2" id="c-aprovar">✅ Aprovar orçamento</button>
             <button class="btn" style="flex:1" id="c-ajustar">Solicitar ajuste</button>
             <button class="btn btn-perigo" style="flex:1" id="c-recusar">Recusar</button>
           </div>
         </div>`}
    <div class="acoes" style="justify-content:center">
      <button class="btn" id="btn-voltar-painel">Voltar ao painel</button>
    </div>`;
  $('#btn-voltar-painel').addEventListener('click', () => { tela = 'previa'; renderizar(); });
  if (!encerrado) {
    $('#c-aprovar').addEventListener('click', () => {
      mudarStatus(orc, 'Aprovado', 'Aprovado pelo cliente'); toast('Orçamento aprovado! Status atualizado no painel.'); renderizar();
    });
    $('#c-ajustar').addEventListener('click', () => {
      const texto = $('#c-ajuste').value.trim();
      mudarStatus(orc, 'Ajuste solicitado', 'Ajuste solicitado', texto); toast('Pedido de ajuste registrado.'); tela = 'previa'; renderizar();
    });
    $('#c-recusar').addEventListener('click', () => {
      if (!confirm('Recusar este orçamento?')) return;
      mudarStatus(orc, 'Recusado', 'Recusado pelo cliente', $('#c-ajuste').value.trim()); toast('Orçamento recusado.'); renderizar();
    });
  }
}

// ---------- WhatsApp / impressão ----------
function enviarWhatsApp(orc) {
  const cli = clienteDe(orc);
  const c = calcular(orc);
  const primeiroNome = String(cli.nome || '').split(' ')[0];
  const mensagem = [
    `Olá, ${primeiroNome}! Preparei seu orçamento da MRL Marques.`,
    '',
    `Projeto: ${orc.titulo}`,
    `Valor total: ${moeda(c.total)}`,
    c.entrada > 0 ? `Entrada: ${moeda(c.entrada)} · Saldo: ${moeda(c.saldo)}${c.parcelas > 1 ? ` em ${c.parcelas}x de ${moeda(c.valorParcela)}` : ''}` : '',
    `Validade: ${dataBR(orc.validade)}`,
    '',
    (modo === 'real' && orc.token)
      ? `Você pode conferir todos os itens e aprovar por aqui: ${location.origin}${location.pathname}?orc=${orc.token}`
      : 'Qualquer dúvida, me chama por aqui. Para aprovar, é só responder esta mensagem.'
  ].filter(Boolean).join('\n');
  const numero = soDigitos(cli.whatsapp);
  const destino = numero.length >= 10 ? `55${numero}` : WHATSAPP_MRL;
  window.open(`https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`, '_blank');
  if (['Rascunho', 'Ajuste solicitado'].includes(orc.status)) {
    mudarStatus(orc, 'Enviado', 'Enviado pelo WhatsApp');
    toast('WhatsApp aberto com a mensagem pronta. Status: Enviado.');
    renderizar();
  } else {
    toast('WhatsApp aberto com a mensagem pronta.');
  }
}
function imprimir(orc) {
  $('#area-impressao').innerHTML = htmlPrevia(orc);
  window.print();
}

// ---------- clientes ----------
function telaClientes() {
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Meus <b>clientes</b></h2>
    <p class="subtitulo">Histórico e totais de cada cliente da demonstração.</p>
    ${estado.clientes.map((cli) => {
      const orcs = estado.orcamentos.filter((o) => o.clienteId === cli.id);
      const totalOrcado = orcs.reduce((s, o) => s + calcular(o).total, 0);
      const totalAprovado = orcs.filter((o) => o.status === 'Aprovado').reduce((s, o) => s + calcular(o).total, 0);
      return `
      <div class="bloco">
        <div class="linha1" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div>
            <div class="cliente" style="font-weight:800;font-size:17px">${esc(cli.nome)}</div>
            <div class="meta" style="color:var(--suave);font-size:13px;line-height:1.6">
              ${esc(cli.empresa || '')}${cli.cidade ? ` · ${esc(cli.cidade)}` : ''}<br>
              WhatsApp ${esc(cli.whatsapp || '—')}${cli.email ? ` · ${esc(cli.email)}` : ''}
            </div>
          </div>
          <div style="text-align:right">
            <div style="color:var(--suave);font-size:12px">Total orçado</div>
            <div style="font-weight:800;color:var(--amarelo2);font-size:18px">${moeda(totalOrcado)}</div>
            <div style="color:var(--suave);font-size:12px">Aprovado: ${moeda(totalAprovado)}</div>
          </div>
        </div>
        ${orcs.length ? orcs.map((o) => cartaoOrcamento(o, true)).join('') : '<p class="vazio">Nenhum orçamento ainda.</p>'}
      </div>`;
    }).join('')}`;
  ligarAcoesOrcamento();
}

// ---------- catálogo ----------
function telaCatalogo() {
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Catálogo de <b>serviços</b></h2>
    <p class="subtitulo">Serviços da MRL Marques com preço sugerido. Toque em usar para começar um orçamento com o item preenchido — dá para alterar tudo depois.</p>
    ${estado.servicos.map((s) => `
      <article class="cartao-orc">
        <div class="linha1">
          <div>
            <div class="cliente">${esc(s.nome)}</div>
            <div class="meta">${esc(s.descricao)}</div>
          </div>
          <div class="total">${moeda(s.preco)}</div>
        </div>
        <div class="acoes">
          <button class="btn btn-primario" data-usar="${s.id}">Usar em novo orçamento</button>
        </div>
      </article>`).join('')}
    <div class="bloco">
      <h3>➕ Novo serviço no <b>catálogo</b></h3>
      <form id="form-servico">
        <div class="grade-3">
          <div class="campo"><label>Nome</label><input id="s-nome" required placeholder="Ex.: Loja virtual"></div>
          <div class="campo"><label>Descrição</label><input id="s-desc" placeholder="Resumo do serviço"></div>
          <div class="campo"><label>Preço sugerido (R$)</label><input id="s-preco" type="number" min="0" step="0.01" required placeholder="0,00"></div>
        </div>
        <button class="btn btn-primario" type="submit">Adicionar ao catálogo</button>
      </form>
    </div>`;
  document.querySelectorAll('[data-usar]').forEach((b) =>
    b.addEventListener('click', () => abrirFormulario(null, b.dataset.usar)));
  $('#form-servico').addEventListener('submit', (e) => {
    e.preventDefault();
    const novoServico = {
      id: 'srv-' + Date.now(),
      nome: $('#s-nome').value.trim(),
      descricao: $('#s-desc').value.trim(),
      preco: Number($('#s-preco').value || 0)
    };
    estado.servicos.push(novoServico);
    salvar(); sincronizar('salvarServico', { servico: novoServico }); toast('Serviço adicionado ao catálogo.'); renderizar();
  });
}


// ---------- tela de acesso: demonstração ou modo real ----------
function telaAcesso() {
  $('#abas').innerHTML = '';
  $('#nav-inferior').innerHTML = '';
  $('#conteudo').innerHTML = `
    <div style="max-width:460px;margin:24px auto">
      <h2 class="titulo-secao" style="text-align:center">MRL <b>Orçamentos</b></h2>
      <p class="subtitulo" style="text-align:center">Crie orçamentos profissionais em minutos, envie pelo WhatsApp e acompanhe a aprovação do cliente.</p>
      <div class="bloco">
        <h3>👀 Ver <b>demonstração</b></h3>
        <p class="subtitulo">Entre sem senha e teste tudo com dados fictícios. Nada é enviado para servidor e a demonstração nunca toca na planilha real.</p>
        <button class="btn btn-primario btn-grande" id="btn-demo">Ver demonstração</button>
      </div>
      <div class="bloco">
        <h3>🔒 Acesso <b>real</b></h3>
        ${URL_PLANILHA ? `
          <p class="subtitulo">Entre com a senha para trabalhar com os dados reais guardados na planilha Google.</p>
          <form id="form-login">
            <div class="campo"><label>Senha de acesso</label>
              <input id="login-senha" type="password" autocomplete="current-password" placeholder="Sua senha"></div>
            <button class="btn btn-grande" type="submit" id="btn-login">Entrar</button>
          </form>`
        : `<p class="subtitulo">O modo real ainda não foi ligado nesta vitrine. Para ativar: implante o <b>apps-script/Codigo.gs</b> na planilha Google e configure a URL <b>/exec</b> em <b>URL_PLANILHA</b>, no topo do <b>js/app.js</b>. O passo a passo está no README do projeto.</p>
          <button class="btn btn-grande" disabled style="opacity:.5">Entrar (aguardando configuração)</button>`}
      </div>
    </div>`;
  $('#btn-demo').addEventListener('click', () => {
    modo = 'demo';
    try { estado = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || seed(); } catch (e) { estado = seed(); }
    salvar();
    tela = 'painel';
    renderizar();
    toast('Modo demonstração: dados fictícios, pode testar à vontade.');
  });
  const form = $('#form-login');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const senha = $('#login-senha').value;
    const btn = $('#btn-login');
    btn.disabled = true; btn.textContent = 'Conferindo...';
    try {
      const r = await apiGet({ acao: 'dados', chave: senha });
      if (!r.ok) {
        toast(r.erro === 'senha_nao_configurada'
          ? 'A senha ainda não foi criada nas propriedades do Apps Script (SENHA_ORCAMENTOS).'
          : 'Senha incorreta. Confira e tente de novo.');
        btn.disabled = false; btn.textContent = 'Entrar';
        return;
      }
      modo = 'real';
      senhaAtual = senha;
      estado = {
        clientes: r.clientes || [],
        servicos: (r.servicos && r.servicos.length) ? r.servicos : seed().servicos,
        orcamentos: r.orcamentos || [],
        seq: r.seq || ((r.orcamentos || []).length + 1)
      };
      tela = 'painel';
      renderizar();
      toast('Bem-vindo! Dados carregados da planilha.');
    } catch (err) {
      toast('Não consegui falar com a planilha. Confira a URL e a implantação.');
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  });
}

// ---------- página pública do cliente (link com token) ----------
let orcamentoPublico = null;
async function carregarPublico(token) {
  tela = 'publico';
  desenharNav();
  $('#abas').innerHTML = '';
  $('#nav-inferior').innerHTML = '';
  $('#conteudo').innerHTML = '<p class="vazio">Carregando seu orçamento...</p>';
  try {
    const r = await apiGet({ acao: 'publico', token });
    if (!r.ok) {
      $('#conteudo').innerHTML = '<div class="bloco" style="text-align:center"><h3>Orçamento não encontrado</h3><p class="subtitulo">Confira o link ou fale com a MRL Marques pelo WhatsApp (12) 99142-1077.</p></div>';
      return;
    }
    orcamentoPublico = r.orcamento;
    estado.clientes = [r.cliente];
    telaPublica();
  } catch (e) {
    $('#conteudo').innerHTML = '<div class="bloco" style="text-align:center"><h3>Não consegui carregar</h3><p class="subtitulo">Confira sua internet e tente de novo, ou fale com a MRL Marques pelo WhatsApp (12) 99142-1077.</p></div>';
  }
}
function telaPublica() {
  const orc = orcamentoPublico;
  if (!orc) return;
  const encerrado = ['Aprovado', 'Recusado', 'Cancelado', 'Vencido'].includes(orc.status);
  $('#conteudo').innerHTML = `
    <h2 class="titulo-secao">Seu <b>orçamento</b></h2>
    <p class="subtitulo">Confira os itens e condições. Status: ${seloStatus(orc.status)}</p>
    ${htmlPrevia(orc)}
    ${encerrado
      ? `<div class="bloco" style="margin-top:18px;text-align:center">
           <h3>${orc.status === 'Aprovado' ? '✅ Orçamento aprovado!' : 'Orçamento ' + esc(orc.status.toLowerCase())}</h3>
           <p class="subtitulo" style="margin:0">${orc.status === 'Aprovado'
             ? 'Obrigado pela confiança! A MRL Marques já foi avisada e entra em contato para começar.'
             : 'Qualquer dúvida, fale com a MRL Marques pelo WhatsApp (12) 99142-1077.'}</p>
         </div>`
      : `<div class="bloco" style="margin-top:18px">
           <div class="campo"><label>Quer pedir algum ajuste? Escreva aqui (opcional)</label>
             <textarea id="p-ajuste" rows="2" placeholder="Ex.: Dá para parcelar o saldo em mais vezes?"></textarea></div>
           <div class="acoes">
             <button class="btn btn-whats btn-grande" style="flex:2" id="p-aprovar">✅ Aprovar orçamento</button>
             <button class="btn" style="flex:1" id="p-ajustar">Solicitar ajuste</button>
             <button class="btn btn-perigo" style="flex:1" id="p-recusar">Recusar</button>
           </div>
         </div>`}`;
  if (encerrado) return;
  async function responder(resposta) {
    const texto = $('#p-ajuste').value.trim();
    try {
      const resp = await fetch(URL_PLANILHA, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ acao: 'responderPublico', token: orc.token, resposta, texto })
      });
      const r = await resp.json();
      if (!r.ok) { toast('Não foi possível registrar: ' + (r.erro || 'tente de novo')); return; }
      orcamentoPublico = r.orcamento;
      toast(resposta === 'aprovado' ? 'Orçamento aprovado. Obrigado!' : 'Resposta registrada. Obrigado!');
      telaPublica();
    } catch (e) {
      toast('Sem conexão. Tente de novo em instantes.');
    }
  }
  $('#p-aprovar').addEventListener('click', () => responder('aprovado'));
  $('#p-ajustar').addEventListener('click', () => responder('ajuste'));
  $('#p-recusar').addEventListener('click', () => {
    if (confirm('Recusar este orçamento?')) responder('recusado');
  });
}

// ---------- início ----------
const tokenPublico = new URLSearchParams(location.search).get('orc');
if (tokenPublico && URL_PLANILHA) {
  carregarPublico(tokenPublico);
} else {
  renderizar();
}
