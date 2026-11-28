/**
 * GETLOG — base da TROCA DE MOTORISTA: planilha "GETLOG - COLETA GERAL - dd.mm.aaaa" (aba WAYBILL),
 * pasta "5.0 - ENVIAR TUCA" (Meu Drive > FORECAST). Um arquivo por dia; vale o do dia (ou o mais recente até hoje).
 * Colunas lidas: PACOTES | 包裹, VENDEDOR | 卖家, ENDEREÇO | 地址, CEP | 邮政编码. Só lê; nunca altera a planilha.
 *
 * Cole como arquivo novo no MESMO projeto do script do Drive e, no começo do doGet, acrescente:
 *     var rw = rotaWaybill_(e); if (rw) return rw;
 * Depois: Implantar > Gerenciar implantações > lápis > Nova versão > Implantar. (Precisa do serviço "Drive API", o mesmo dos coletados.)
 * Devolve { ok:true, dados:{ dia, total, modificadoEm, sellers:[[nome,qtd]], cep:[[cep,qtd]], end:[[endereco,qtd]] } }.
 */
var WB_PASTA_NOME = '5.0 - ENVIAR TUCA';
var WB_NOME = /^GETLOG - COLETA GERAL - (\d{2})\.(\d{2})\.(\d{4})/i;
var WB_ABA = 'WAYBILL';
var WB_TZ = 'America/Sao_Paulo';

function wbJson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function wbNrm_(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); }

function rotaWaybill_(e) {
  if (!(e && e.parameter && e.parameter.fonte === 'waybill')) return null;
  try {
    var d = waybill_();
    if (!d) return wbJson_({ ok: false, erro: 'sem planilha' });
    var t = e.parameter.tipo;
    if (t) { // números dos pacotes de um seller / CEP / endereço (é só isto que a página manda ao robô)
      var g = (d.pac[t === 'cep' ? 'c' : t === 'end' ? 'e' : 's'] || {})[String(e.parameter.alvo || '')] || [];
      return wbJson_({ ok: true, dados: { pacotes: g } });
    }
    var o = {}; for (var k in d) if (k !== 'pac') o[k] = d[k];
    return wbJson_({ ok: true, dados: o });
  }
  catch (err) { return wbJson_({ ok: false, erro: String(err) }); }
}

function wbArquivo_() {
  var pastas = DriveApp.getFoldersByName(WB_PASTA_NOME);
  var hoje = Utilities.formatDate(new Date(), WB_TZ, 'yyyyMMdd'), melhor = null, mk = '', ult = null, uk = '';
  while (pastas.hasNext()) {
    var it = pastas.next().getFiles();
    while (it.hasNext()) {
      var f = it.next(), m = WB_NOME.exec(f.getName());
      if (!m) continue;
      var k = m[3] + m[2] + m[1];
      if (k <= hoje && k > mk) { mk = k; melhor = f; }
      if (k > uk) { uk = k; ult = f; }
    }
  }
  return melhor || ult;
}

function waybill_() {
  var f = wbArquivo_();
  if (!f) return null;
  var sig = f.getLastUpdated().toISOString() + '|' + f.getId();
  var pasta = pastaCacheColeta_(), nome = 'waybill.json', ci = pasta.getFilesByName(nome), velho = ci.hasNext() ? ci.next() : null;
  if (velho && velho.getDescription() === sig) return JSON.parse(velho.getBlob().getDataAsString());
  var dados = wbResumir_(f);
  dados.modificadoEm = f.getLastUpdated().toISOString();
  var txt = JSON.stringify(dados);
  if (velho) { velho.setContent(txt); velho.setDescription(sig); } else pasta.createFile(nome, txt, MimeType.PLAIN_TEXT).setDescription(sig);
  return dados;
}

function wbResumir_(f) {
  var id = f.getId(), tmp = null;
  if (f.getMimeType() !== MimeType.GOOGLE_SHEETS) { tmp = Drive.Files.create({ name: 'tmp waybill', mimeType: MimeType.GOOGLE_SHEETS }, f.getBlob()); id = tmp.id; }
  try {
    var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName(WB_ABA) || ss.getSheets().filter(function (s) { return wbNrm_(s.getName()) === WB_ABA; })[0];
    if (!sh) throw new Error('Aba WAYBILL não encontrada');
    var v = sh.getDataRange().getValues(), cab = v[0].map(wbNrm_);
    function col(re) { var i = cab.findIndex(function (h) { return re.test(h); }); if (i < 0) throw new Error('Coluna não encontrada: ' + re); return i; }
    var iP = col(/^PACOTES/), iV = col(/^VENDEDOR/), iE = col(/^ENDERECO/), iC = col(/^CEP/);
    var S = {}, C = {}, E = {}, total = 0, P = { s: {}, c: {}, e: {} };
    function soma(o, k, p, grupo) { if (!k) return; o[k] = (o[k] || 0) + 1; (P[grupo][k] = P[grupo][k] || []).push(p); }
    for (var r = 1; r < v.length; r++) {
      var l = v[r];
      if (!String(l[iP] == null ? '' : l[iP]).trim()) continue; // sem número de pacote = linha vazia
      total++;
      var pk = String(l[iP]).trim();
      soma(S, String(l[iV] || '').trim(), pk, 's');
      var cep = String(l[iC] || '').replace(/\D/g, ''); if (cep && cep.length < 8) cep = ('00000000' + cep).slice(-8);
      soma(C, cep, pk, 'c');
      soma(E, String(l[iE] || '').trim(), pk, 'e');
    }
    function lista(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }); }
    return { dia: (WB_NOME.exec(f.getName()) || []).slice(1, 4).join('.'), total: total, sellers: lista(S), cep: lista(C), end: lista(E), pac: P };
  } finally { if (tmp) DriveApp.getFileById(tmp.id).setTrashed(true); }
}

/** Teste manual (rodar no editor): mostra no registro quantos pacotes/sellers a planilha de hoje tem. Não altera nada. */
function testeWaybill() {
  var d = waybill_();
  if (!d) { Logger.log('SEM PLANILHA na pasta ' + WB_PASTA_NOME); return; }
  Logger.log('OK dia=' + d.dia + ' pacotes=' + d.total + ' sellers=' + d.sellers.length + ' ceps=' + d.cep.length + ' enderecos=' + d.end.length + ' | 1o seller=' + JSON.stringify(d.sellers[0]));
}
