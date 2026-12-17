/**
 * MRL Orçamentos — ponte entre o PWA e a planilha Google (banco de dados)
 *
 * COMO IMPLANTAR (uma vez só):
 * 1. Crie uma planilha Google nova (ex.: "MRL Marques — Banco de Dados de Orçamentos").
 * 2. Na planilha, abra Extensões > Apps Script, apague o conteúdo e cole este arquivo inteiro.
 * 3. Salve e execute a função prepararPlanilha() uma vez (autorize quando o Google pedir).
 * 4. Em Configurações do projeto > Propriedades do script, crie a propriedade
 *    SENHA_ORCAMENTOS com a senha de acesso ao painel. A senha NUNCA fica no código.
 * 5. Clique em Implantar > Nova implantação > App da web:
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 6. Copie a URL terminada em /exec e configure em URL_PLANILHA no topo do js/app.js.
 *
 * ATUALIZAÇÕES FUTURAS: cole o código novo, salve e implante como NOVA VERSÃO
 * da implantação existente (a URL /exec continua a mesma). Só rode
 * prepararPlanilha() de novo se surgirem abas/colunas novas.
 *
 * Para um cliente pagante, a planilha e este script devem ficar na conta
 * Google do próprio cliente.
 */

var ABAS = {
  Clientes: ['ID', 'Nome', 'Empresa', 'WhatsApp', 'Email', 'Cidade', 'Observacoes', 'CriadoEm'],
  Servicos: ['ID', 'Nome', 'Descricao', 'PrecoSugerido', 'Ativo'],
  Orcamentos: ['ID', 'Numero', 'ClienteId', 'ClienteNome', 'Titulo', 'Status', 'Subtotal', 'Desconto',
    'DescontoTipo', 'DescontoValor', 'Total', 'Entrada', 'Saldo', 'FormaPagamento', 'Parcelas',
    'PrazoEntrega', 'Validade', 'Observacoes', 'Inclusos', 'NaoInclusos', 'TokenPublico',
    'CriadoEm', 'EnviadoEm', 'VisualizadoEm', 'AprovadoEm'],
  ItensOrcamento: ['ID', 'OrcamentoId', 'Descricao', 'Detalhes', 'Quantidade', 'ValorUnitario', 'Subtotal'],
  Historico: ['ID', 'OrcamentoId', 'Data', 'Evento', 'Detalhes']
};

var SERVICOS_INICIAIS = [
  ['Sistema de agendamento', 'Página de agendamento online com painel da equipe e confirmação pelo WhatsApp.', 1497],
  ['Sistema de gerenciamento', 'Clientes, pedidos, estoque e relatórios de vendas em um só lugar.', 2497],
  ['Catálogo online', 'Vitrine de produtos com pedidos direto no WhatsApp da loja.', 997],
  ['Automação de planilhas', 'Planilhas Google trabalhando sozinhas: relatórios, avisos e organização automática.', 797],
  ['Automação com n8n', 'Integração entre sistemas e mensagens automáticas para o seu negócio.', 1197],
  ['Aplicativo PWA', 'App instalável no celular, sem loja de aplicativos, com a identidade da sua marca.', 1797],
  ['Suporte mensal', 'Suporte e pequenas melhorias todo mês, sem preocupação.', 99],
  ['Personalização adicional', 'Ajustes e funcionalidades sob medida para a sua operação.', 497]
];

// ---------- preparação da planilha ----------
function prepararPlanilha() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ABAS).forEach(function (nome) {
    var aba = ss.getSheetByName(nome) || ss.insertSheet(nome);
    var cabecalhos = ABAS[nome];
    var atuais = aba.getLastColumn() > 0
      ? aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0]
      : [];
    // completa cabeçalhos que faltarem, sem apagar dados existentes
    cabecalhos.forEach(function (cab, i) {
      if (atuais[i] !== cab) aba.getRange(1, i + 1).setValue(cab);
    });
    aba.getRange(1, 1, 1, cabecalhos.length)
      .setBackground('#171200').setFontColor('#f5c518').setFontWeight('bold');
    aba.setFrozenRows(1);
    aba.autoResizeColumns(1, cabecalhos.length);
  });

  // catálogo inicial, só se a aba Servicos estiver vazia
  var servicos = ss.getSheetByName('Servicos');
  if (servicos.getLastRow() < 2) {
    SERVICOS_INICIAIS.forEach(function (s, i) {
      servicos.appendRow(['srv-' + (i + 1), s[0], s[1], s[2], 'Sim']);
    });
  }

  // remove a aba padrão vazia, se existir
  ['Página1', 'Sheet1', 'Planilha1'].forEach(function (nome) {
    var aba = ss.getSheetByName(nome);
    if (aba && aba.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(aba);
  });
  return 'Planilha preparada: ' + Object.keys(ABAS).join(', ');
}

// ---------- utilidades ----------
function aba_(nome) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
}
function lerAba_(nome) {
  var aba = aba_(nome);
  if (!aba || aba.getLastRow() < 2) return [];
  var valores = aba.getDataRange().getValues();
  var cab = valores[0];
  return valores.slice(1).filter(function (linha) { return linha[0] !== ''; }).map(function (linha) {
    var obj = {};
    cab.forEach(function (c, i) { obj[c] = linha[i]; });
    return obj;
  });
}
function linhaDoId_(nome, id) {
  var aba = aba_(nome);
  if (!aba || aba.getLastRow() < 2) return -1;
  var ids = aba.getRange(2, 1, aba.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return -1;
}
function gravarLinha_(nome, valores) {
  var aba = aba_(nome);
  var linha = linhaDoId_(nome, valores[0]);
  if (linha > 0) aba.getRange(linha, 1, 1, valores.length).setValues([valores]);
  else aba.appendRow(valores);
}
function excluirLinhas_(nome, campo, valor) {
  var aba = aba_(nome);
  if (!aba || aba.getLastRow() < 2) return;
  var cab = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0];
  var col = cab.indexOf(campo) + 1;
  if (col < 1) return;
  var valores = aba.getRange(2, col, aba.getLastRow() - 1, 1).getValues();
  for (var i = valores.length - 1; i >= 0; i--) {
    if (String(valores[i][0]) === String(valor)) aba.deleteRow(i + 2);
  }
}
function hoje_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}
function agora_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
}
function dataISO_(valor) {
  if (!valor) return '';
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(valor).slice(0, 10);
}
function numero_(valor) {
  var n = Number(valor);
  return isNaN(n) ? 0 : n;
}
function novoId_(prefixo) {
  return prefixo + '-' + new Date().getTime() + '-' + Math.floor(Math.random() * 100000);
}
function gerarToken_() {
  var parte = function () { return Math.random().toString(36).slice(2, 10); };
  return parte() + parte() + parte();
}
function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
function senhaConfere_(chave) {
  var senha = PropertiesService.getScriptProperties().getProperty('SENHA_ORCAMENTOS');
  if (!senha) return 'senha_nao_configurada';
  return String(chave || '') === senha ? '' : 'senha_incorreta';
}

// ---------- montagem dos objetos ----------
function montarDados_() {
  var clientes = lerAba_('Clientes').map(function (c) {
    return {
      id: String(c.ID), nome: c.Nome, empresa: c.Empresa, whatsapp: String(c.WhatsApp || ''),
      email: c.Email, cidade: c.Cidade
    };
  });
  var servicos = lerAba_('Servicos')
    .filter(function (s) { return String(s.Ativo).toLowerCase() !== 'não' && String(s.Ativo).toLowerCase() !== 'nao'; })
    .map(function (s) {
      return { id: String(s.ID), nome: s.Nome, descricao: s.Descricao, preco: numero_(s.PrecoSugerido) };
    });
  var itens = lerAba_('ItensOrcamento');
  var historico = lerAba_('Historico');
  var orcamentos = lerAba_('Orcamentos').map(function (o) {
    return montarOrcamento_(o, itens, historico);
  });
  var seq = orcamentos.length + 1;
  orcamentos.forEach(function (o) {
    var m = String(o.numero).match(/(\d+)$/);
    if (m) seq = Math.max(seq, Number(m[1]) + 1);
  });
  return { ok: true, clientes: clientes, servicos: servicos, orcamentos: orcamentos, seq: seq };
}
function montarOrcamento_(o, itens, historico) {
  return {
    id: String(o.ID), numero: o.Numero, clienteId: String(o.ClienteId), titulo: o.Titulo,
    status: o.Status, descontoTipo: o.DescontoTipo || '%', descontoValor: numero_(o.DescontoValor),
    entrada: numero_(o.Entrada), pagamento: o.FormaPagamento, parcelas: numero_(o.Parcelas) || 1,
    prazo: o.PrazoEntrega, validade: dataISO_(o.Validade), observacoes: o.Observacoes,
    inclusos: o.Inclusos, naoInclusos: o.NaoInclusos, token: String(o.TokenPublico || ''),
    criadoEm: dataISO_(o.CriadoEm),
    itens: itens.filter(function (i) { return String(i.OrcamentoId) === String(o.ID); }).map(function (i) {
      return {
        descricao: i.Descricao, detalhes: i.Detalhes,
        quantidade: numero_(i.Quantidade), valorUnitario: numero_(i.ValorUnitario)
      };
    }),
    historico: historico.filter(function (h) { return String(h.OrcamentoId) === String(o.ID); }).map(function (h) {
      return { data: dataISO_(h.Data), evento: h.Evento, detalhes: h.Detalhes };
    })
  };
}
function clientePublico_(clienteId) {
  var c = lerAba_('Clientes').filter(function (x) { return String(x.ID) === String(clienteId); })[0];
  if (!c) return { id: String(clienteId), nome: 'Cliente', empresa: '', whatsapp: '', email: '', cidade: '' };
  return {
    id: String(c.ID), nome: c.Nome, empresa: c.Empresa,
    whatsapp: String(c.WhatsApp || ''), email: c.Email, cidade: c.Cidade
  };
}
function registrarHistorico_(orcamentoId, evento, detalhes) {
  aba_('Historico').appendRow([novoId_('hist'), orcamentoId, agora_(), evento, detalhes || '']);
}
function calcular_(orc) {
  var subtotal = (orc.itens || []).reduce(function (s, i) {
    return s + numero_(i.quantidade) * numero_(i.valorUnitario);
  }, 0);
  var desconto = orc.descontoTipo === '%'
    ? subtotal * numero_(orc.descontoValor) / 100
    : numero_(orc.descontoValor);
  desconto = Math.min(desconto, subtotal);
  var total = Math.max(0, subtotal - desconto);
  var entrada = Math.min(numero_(orc.entrada), total);
  return { subtotal: subtotal, desconto: desconto, total: total, entrada: entrada, saldo: Math.max(0, total - entrada) };
}

// ---------- gravações ----------
function salvarCliente_(cli) {
  if (!cli || !cli.id) return;
  var existente = lerAba_('Clientes').filter(function (c) { return String(c.ID) === String(cli.id); })[0];
  gravarLinha_('Clientes', [
    cli.id, cli.nome || '', cli.empresa || '', cli.whatsapp || '', cli.email || '',
    cli.cidade || '', cli.observacoes || '', existente ? dataISO_(existente.CriadoEm) : hoje_()
  ]);
}
function salvarServico_(srv) {
  if (!srv || !srv.id) return;
  gravarLinha_('Servicos', [srv.id, srv.nome || '', srv.descricao || '', numero_(srv.preco), 'Sim']);
}
function salvarOrcamento_(orc, cli) {
  if (cli) salvarCliente_(cli);
  var calc = calcular_(orc);
  var existente = lerAba_('Orcamentos').filter(function (o) { return String(o.ID) === String(orc.id); })[0];
  var token = orc.token || (existente && existente.TokenPublico) || gerarToken_();
  gravarLinha_('Orcamentos', [
    orc.id, orc.numero, orc.clienteId, cli ? cli.nome : (existente ? existente.ClienteNome : ''),
    orc.titulo, orc.status, calc.subtotal, calc.desconto, orc.descontoTipo || '%',
    numero_(orc.descontoValor), calc.total, calc.entrada, calc.saldo, orc.pagamento,
    numero_(orc.parcelas) || 1, orc.prazo, orc.validade, orc.observacoes || '',
    orc.inclusos || '', orc.naoInclusos || '', token,
    orc.criadoEm || hoje_(),
    existente ? dataISO_(existente.EnviadoEm) : '',
    existente ? dataISO_(existente.VisualizadoEm) : '',
    existente ? dataISO_(existente.AprovadoEm) : ''
  ]);
  // itens: regrava do zero para refletir edições
  excluirLinhas_('ItensOrcamento', 'OrcamentoId', orc.id);
  (orc.itens || []).forEach(function (i) {
    aba_('ItensOrcamento').appendRow([
      novoId_('item'), orc.id, i.descricao, i.detalhes || '',
      numero_(i.quantidade), numero_(i.valorUnitario),
      numero_(i.quantidade) * numero_(i.valorUnitario)
    ]);
  });
  // histórico: só acrescenta eventos que ainda não estão na planilha
  var jaTem = lerAba_('Historico').filter(function (h) { return String(h.OrcamentoId) === String(orc.id); }).length;
  (orc.historico || []).slice(jaTem).forEach(function (h) {
    aba_('Historico').appendRow([novoId_('hist'), orc.id, h.data || agora_(), h.evento, h.detalhes || '']);
  });
  return token;
}
function atualizarStatus_(id, status, evento, detalhes) {
  var linha = linhaDoId_('Orcamentos', id);
  if (linha < 0) return false;
  var aba = aba_('Orcamentos');
  var cab = ABAS.Orcamentos;
  aba.getRange(linha, cab.indexOf('Status') + 1).setValue(status);
  if (status === 'Enviado') aba.getRange(linha, cab.indexOf('EnviadoEm') + 1).setValue(agora_());
  if (status === 'Visualizado') aba.getRange(linha, cab.indexOf('VisualizadoEm') + 1).setValue(agora_());
  if (status === 'Aprovado') aba.getRange(linha, cab.indexOf('AprovadoEm') + 1).setValue(agora_());
  if (evento) registrarHistorico_(id, evento, detalhes);
  return true;
}

// ---------- endpoints ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!p.acao) return resposta_({ ok: true, servico: 'mrl-orcamentos' });

  if (p.acao === 'publico') {
    var orc = lerAba_('Orcamentos').filter(function (o) {
      return p.token && String(o.TokenPublico) === String(p.token);
    })[0];
    if (!orc) return resposta_({ ok: false, erro: 'nao_encontrado' });
    if (orc.Status === 'Enviado') {
      atualizarStatus_(orc.ID, 'Visualizado', 'Visualizado pelo cliente', '');
      orc.Status = 'Visualizado';
    }
    return resposta_({
      ok: true,
      orcamento: montarOrcamento_(orc, lerAba_('ItensOrcamento'), lerAba_('Historico')),
      cliente: clientePublico_(orc.ClienteId)
    });
  }

  if (p.acao === 'dados') {
    var erro = senhaConfere_(p.chave);
    if (erro) return resposta_({ ok: false, erro: erro });
    return resposta_(montarDados_());
  }

  return resposta_({ ok: false, erro: 'acao_desconhecida' });
}

function doPost(e) {
  var corpo = {};
  try { corpo = JSON.parse(e.postData.contents); } catch (err) { /* corpo inválido */ }

  var trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try {
    // resposta pública do cliente, sem senha, só pelo token do orçamento
    if (corpo.acao === 'responderPublico') {
      var orc = lerAba_('Orcamentos').filter(function (o) {
        return corpo.token && String(o.TokenPublico) === String(corpo.token);
      })[0];
      if (!orc) return resposta_({ ok: false, erro: 'nao_encontrado' });
      if (['Aprovado', 'Recusado', 'Cancelado'].indexOf(orc.Status) >= 0) {
        return resposta_({ ok: false, erro: 'orcamento_encerrado' });
      }
      if (orc.Validade && dataISO_(orc.Validade) < hoje_()) {
        atualizarStatus_(orc.ID, 'Vencido', 'Vencido sem resposta', '');
        return resposta_({ ok: false, erro: 'orcamento_vencido' });
      }
      var mapa = {
        aprovado: ['Aprovado', 'Aprovado pelo cliente'],
        ajuste: ['Ajuste solicitado', 'Ajuste solicitado'],
        recusado: ['Recusado', 'Recusado pelo cliente']
      };
      var destino = mapa[corpo.resposta];
      if (!destino) return resposta_({ ok: false, erro: 'resposta_invalida' });
      atualizarStatus_(orc.ID, destino[0], destino[1], corpo.texto || '');
      var atualizado = lerAba_('Orcamentos').filter(function (o) { return String(o.ID) === String(orc.ID); })[0];
      return resposta_({
        ok: true,
        orcamento: montarOrcamento_(atualizado, lerAba_('ItensOrcamento'), lerAba_('Historico'))
      });
    }

    var erro = senhaConfere_(corpo.chave);
    if (erro) return resposta_({ ok: false, erro: erro });

    switch (corpo.acao) {
      case 'salvarCliente':
        salvarCliente_(corpo.cliente);
        return resposta_({ ok: true });
      case 'excluirCliente':
        excluirLinhas_('Clientes', 'ID', corpo.id);
        return resposta_({ ok: true });
      case 'salvarServico':
        salvarServico_(corpo.servico);
        return resposta_({ ok: true });
      case 'salvarOrcamento':
        var token = salvarOrcamento_(corpo.orcamento, corpo.cliente);
        return resposta_({ ok: true, token: token });
      case 'excluirOrcamento':
        excluirLinhas_('Orcamentos', 'ID', corpo.id);
        excluirLinhas_('ItensOrcamento', 'OrcamentoId', corpo.id);
        excluirLinhas_('Historico', 'OrcamentoId', corpo.id);
        return resposta_({ ok: true });
      case 'atualizarStatus':
        return resposta_({ ok: atualizarStatus_(corpo.id, corpo.status, corpo.evento, corpo.detalhes) });
      default:
        return resposta_({ ok: false, erro: 'acao_desconhecida' });
    }
  } finally {
    trava.releaseLock();
  }
}
