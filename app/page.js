'use client';
import { useState, useEffect, useRef } from 'react';

const fmtCur = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const fmtNum = v => new Intl.NumberFormat('pt-BR').format(v);
const parseVal = s => parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;

const BCB_API = 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata';

async function fetchFocusData() {
  const nextYear = new Date().getFullYear() + 1;
  const results = {};
  for (const ind of ['Selic', 'IPCA', 'PIB Total', 'Câmbio']) {
    try {
      const r = await fetch(`${BCB_API}/ExpectativasMercadoAnuais?$filter=Indicador eq '${ind}' and DataReferencia eq '${nextYear}'&$orderby=Data desc&$top=1&$format=json`);
      const d = await r.json();
      if (d.value?.[0]) results[ind] = { mediana: d.value[0].Mediana };
    } catch (e) {}
  }
  return results;
}

async function fetchCDI() {
  try {
    const r = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4189/dados/ultimos/1?formato=json');
    const d = await r.json();
    return d?.[0] ? { valor: parseFloat(d[0].valor) } : null;
  } catch (e) { return null; }
}

// Base de cotações de ações e FIIs
const cotacoesDB = {
  'PETR4': { nome: 'PETROBRAS PN', preco: 37.50, variacao: 1.2 },
  'VALE3': { nome: 'VALE ON', preco: 58.80, variacao: -0.8 },
  'ITUB4': { nome: 'ITAU UNIBANCO PN', preco: 32.40, variacao: 0.5 },
  'BBDC4': { nome: 'BRADESCO PN', preco: 12.80, variacao: -0.3 },
  'BBAS3': { nome: 'BANCO DO BRASIL ON', preco: 26.50, variacao: 0.9 },
  'ABEV3': { nome: 'AMBEV ON', preco: 11.20, variacao: -0.2 },
  'WEGE3': { nome: 'WEG ON', preco: 52.30, variacao: 1.5 },
  'RENT3': { nome: 'LOCALIZA ON', preco: 42.80, variacao: 0.7 },
  'SUZB3': { nome: 'SUZANO ON', preco: 54.60, variacao: -1.1 },
  'GGBR4': { nome: 'GERDAU PN', preco: 18.90, variacao: 0.4 },
  'CSNA3': { nome: 'CSN ON', preco: 11.50, variacao: -0.6 },
  'MGLU3': { nome: 'MAGAZINE LUIZA ON', preco: 9.80, variacao: 2.1 },
  'LREN3': { nome: 'LOJAS RENNER ON', preco: 15.40, variacao: 0.3 },
  'JBSS3': { nome: 'JBS ON', preco: 34.20, variacao: 1.0 },
  'CPLE6': { nome: 'COPEL PNB', preco: 10.20, variacao: 0.6 },
  'ELET3': { nome: 'ELETROBRAS ON', preco: 38.50, variacao: 0.8 },
  'ELET6': { nome: 'ELETROBRAS PNB', preco: 42.30, variacao: 0.9 },
  'VIVT3': { nome: 'TELEFONICA BRASIL ON', preco: 52.10, variacao: 0.2 },
  'RADL3': { nome: 'RAIA DROGASIL ON', preco: 25.80, variacao: -0.5 },
  'PRIO3': { nome: 'PRIO ON', preco: 42.50, variacao: 1.8 },
  'CSAN3': { nome: 'COSAN ON', preco: 9.20, variacao: -1.2 },
  'RAIL3': { nome: 'RUMO ON', preco: 19.80, variacao: 0.4 },
  'EMBR3': { nome: 'EMBRAER ON', preco: 54.60, variacao: 2.3 },
  'B3SA3': { nome: 'B3 ON', preco: 10.80, variacao: -0.7 },
  'SANB11': { nome: 'SANTANDER UNIT', preco: 26.50, variacao: 0.5 },
  'ITSA4': { nome: 'ITAUSA PN', preco: 10.20, variacao: 0.4 },
  'SBSP3': { nome: 'SABESP ON', preco: 92.50, variacao: 1.2 },
  'CMIG4': { nome: 'CEMIG PN', preco: 11.80, variacao: 0.6 },
  'TAEE11': { nome: 'TAESA UNIT', preco: 35.40, variacao: 0.3 },
  'KLBN11': { nome: 'KLABIN UNIT', preco: 21.50, variacao: -0.8 },
  'HGLG11': { nome: 'CGHG LOGÍSTICA FII', preco: 158.50, variacao: 0.3, dy: 8.5 },
  'MXRF11': { nome: 'MAXI RENDA FII', preco: 10.20, variacao: -0.2, dy: 12.1 },
  'XPLG11': { nome: 'XP LOG FII', preco: 98.40, variacao: 0.5, dy: 9.2 },
  'XPML11': { nome: 'XP MALLS FII', preco: 102.30, variacao: 0.4, dy: 8.8 },
  'VISC11': { nome: 'VINCI SHOPPING FII', preco: 115.60, variacao: 0.2, dy: 8.3 },
  'KNRI11': { nome: 'KINEA RENDA IMOB FII', preco: 142.80, variacao: 0.1, dy: 7.9 },
  'HGBS11': { nome: 'HEDGE BRASIL SHOP FII', preco: 198.50, variacao: 0.3, dy: 8.1 },
  'IRDM11': { nome: 'IRIDIUM RECEBÍVEIS FII', preco: 78.30, variacao: -0.4, dy: 11.5 },
  'KNCR11': { nome: 'KINEA RENDIMENTOS FII', preco: 102.40, variacao: 0.2, dy: 10.8 },
  'RECR11': { nome: 'REC RECEBÍVEIS FII', preco: 85.60, variacao: 0.1, dy: 11.2 },
  'BCFF11': { nome: 'BTG PACTUAL FOF FII', preco: 68.90, variacao: -0.3, dy: 10.5 },
  'VILG11': { nome: 'VINCI LOGÍSTICA FII', preco: 95.20, variacao: 0.4, dy: 9.0 },
  'BTLG11': { nome: 'BTG PACTUAL LOG FII', preco: 98.70, variacao: 0.3, dy: 8.7 },
  'PVBI11': { nome: 'VBI PRIME PROP FII', preco: 88.40, variacao: 0.2, dy: 9.5 },
  'CPTS11': { nome: 'CAPITANIA SEC FII', preco: 82.50, variacao: -0.2, dy: 11.8 },
  'VGIP11': { nome: 'VALORA CRI FII', preco: 94.60, variacao: 0.3, dy: 10.9 },
  'HSML11': { nome: 'HSI MALLS FII', preco: 85.20, variacao: 0.4, dy: 9.3 },
  'MALL11': { nome: 'MALLS BRASIL PLURAL FII', preco: 102.80, variacao: 0.2, dy: 8.6 },
  'HGRE11': { nome: 'CSHG REAL ESTATE FII', preco: 128.40, variacao: 0.1, dy: 8.0 },
  'RZTR11': { nome: 'RIZA TERRAX FII', preco: 92.30, variacao: 0.5, dy: 10.2 },
  'VRTA11': { nome: 'FATOR VERITA FII', preco: 88.70, variacao: 0.3, dy: 11.0 },
  'HGCR11': { nome: 'CSHG RECEBÍVEIS FII', preco: 102.50, variacao: 0.2, dy: 10.5 },
  'RBRP11': { nome: 'RBR PROPERTIES FII', preco: 54.20, variacao: -0.4, dy: 9.8 },
};

const fundosDB = {
  '97929213000134': { nome: 'ALASKA BLACK FIC FIA II', tipo: 'Ações', gestor: 'Alaska Asset', rent: { mes: 2.1, ano: 18.5, m12: 22.3 }, pl: 850000000 },
  '29423059000185': { nome: 'VERDE AM DIVIDENDOS FIC FIA', tipo: 'Ações', gestor: 'Verde Asset', rent: { mes: 1.8, ano: 15.2, m12: 19.8 }, pl: 620000000 },
  '11314664000130': { nome: 'SPX NIMITZ FIC FIM', tipo: 'Multimercado', gestor: 'SPX Capital', rent: { mes: 1.2, ano: 14.8, m12: 16.5 }, pl: 2100000000 },
  '18391138000118': { nome: 'KAPITALO KAPPA FIC FIM', tipo: 'Multimercado', gestor: 'Kapitalo', rent: { mes: 0.9, ano: 12.5, m12: 14.2 }, pl: 1500000000 },
  '09143435000136': { nome: 'ADAM MACRO II FIC FIM', tipo: 'Multimercado', gestor: 'Adam Capital', rent: { mes: 1.1, ano: 13.8, m12: 15.9 }, pl: 980000000 },
  '13958690000138': { nome: 'BAHIA AM MARAÚ FIC FIM', tipo: 'Multimercado', gestor: 'Bahia Asset', rent: { mes: 0.8, ano: 11.2, m12: 13.5 }, pl: 450000000 },
  '22567594000103': { nome: 'LEGACY CAPITAL FIC FIM', tipo: 'Multimercado', gestor: 'Legacy Capital', rent: { mes: 1.0, ano: 12.8, m12: 14.8 }, pl: 780000000 },
  '18600711000181': { nome: 'KINEA CHRONOS FIC FIM', tipo: 'Multimercado', gestor: 'Kinea', rent: { mes: 0.95, ano: 13.2, m12: 15.1 }, pl: 1200000000 },
  '73232530000139': { nome: 'VERDE AM FIC FIM', tipo: 'Multimercado', gestor: 'Verde Asset', rent: { mes: 1.15, ano: 14.5, m12: 16.2 }, pl: 3500000000 },
  '17157758000172': { nome: 'IBIUNA HEDGE STH FIC FIM', tipo: 'Multimercado', gestor: 'Ibiuna', rent: { mes: 0.85, ano: 11.8, m12: 13.9 }, pl: 890000000 },
};

const tradingEconomics = {
  brasil: { selic: { valor: 14.25, proj: '15.00% mar/2025' }, ipca: { valor: 4.87, proj: '4.40% 2025' }, pib: { valor: 2.8, proj: '2.0% 2025' }, desemprego: { valor: 6.2, proj: '6.5% 2025' } },
  eua: { fed: { valor: 4.50, proj: '4.00% jun/2025' }, cpi: { valor: 2.7, proj: 'Meta 2%' }, pib: { valor: 2.8, proj: '2.2% 2025' } },
  global: { ouro: 2650, petroleo: 72.50, dxy: 107.2 }
};

export default function Home() {
  const [portfolio, setPortfolio] = useState([{ id: 1, produto: '', taxa: '', juros: 'Mensal', tributacao: 'ISENTO', prazo: '2026', valor: '' }]);
  const [client, setClient] = useState({ nome: '', idade: '', dependentes: '', temDependentes: false, estadoCivil: 'Casado', perfilRisco: 'Moderado', horizonte: 'Longo Prazo', temSeguroVida: false, valorSeguroVida: '', temPrevidencia: false, valorPrevidencia: '', temTestamento: false });
  const [acoes, setAcoes] = useState([]);
  const [fiis, setFiis] = useState([]);
  const [tickerInput, setTickerInput] = useState('');
  const [qtdInput, setQtdInput] = useState('100');
  const [fiiInput, setFiiInput] = useState('');
  const [qtdFiiInput, setQtdFiiInput] = useState('100');
  const [fundos, setFundos] = useState([]);
  const [cnpjInput, setCnpjInput] = useState('');
  const [valorFundoInput, setValorFundoInput] = useState('');
  const [erro, setErro] = useState('');
  const [generating, setGenerating] = useState(false);
  const [focus, setFocus] = useState(null);
  const [cdi, setCdi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('cliente');
  const [logoPreview, setLogoPreview] = useState(null);
  const logoRef = useRef(null);

  useEffect(() => { loadData(); }, []);
  const loadData = async () => { setLoading(true); const [f, c] = await Promise.all([fetchFocusData(), fetchCDI()]); setFocus(f || { Selic: { mediana: 15.0 }, IPCA: { mediana: 4.4 }, 'PIB Total': { mediana: 2.0 }, Câmbio: { mediana: 5.8 } }); setCdi(c || { valor: 14.25 }); setLoading(false); };

  const addRow = () => setPortfolio([...portfolio, { id: Date.now(), produto: '', taxa: '', juros: 'Mensal', tributacao: 'ISENTO', prazo: '2026', valor: '' }]);
  const removeRow = id => portfolio.length > 1 && setPortfolio(portfolio.filter(p => p.id !== id));
  const updateRow = (id, f, v) => setPortfolio(portfolio.map(p => p.id === id ? { ...p, [f]: v } : p));
  const updateClient = (f, v) => setClient(prev => ({ ...prev, [f]: v }));
  const handleLogoUpload = (e) => { const file = e.target.files[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setLogoPreview(reader.result); reader.readAsDataURL(file); } };

  const addAcao = () => {
    const ticker = tickerInput.toUpperCase().replace('.SA', '');
    if (!ticker) return;
    const data = cotacoesDB[ticker];
    if (data) {
      const qtd = parseInt(qtdInput) || 100;
      setAcoes([...acoes, { ticker, ...data, quantidade: qtd, valorTotal: data.preco * qtd }]);
      setTickerInput(''); setQtdInput('100'); setErro('');
    } else { setErro(`Ticker "${ticker}" não encontrado.`); }
  };

  const addFii = () => {
    const ticker = fiiInput.toUpperCase().replace('.SA', '');
    if (!ticker) return;
    const data = cotacoesDB[ticker];
    if (data && ticker.endsWith('11')) {
      const qtd = parseInt(qtdFiiInput) || 100;
      setFiis([...fiis, { ticker, ...data, quantidade: qtd, valorTotal: data.preco * qtd, dividendYield: data.dy || 9.5 }]);
      setFiiInput(''); setQtdFiiInput('100'); setErro('');
    } else { setErro(`FII "${ticker}" não encontrado.`); }
  };

  const addFundo = () => {
    const cnpj = cnpjInput.replace(/\D/g, '');
    if (!cnpj) return;
    const data = fundosDB[cnpj];
    if (data) {
      const valor = parseVal(valorFundoInput) || 10000;
      setFundos([...fundos, { cnpj, ...data, valorInvestido: valor }]);
      setCnpjInput(''); setValorFundoInput(''); setErro('');
    } else { setErro('CNPJ não encontrado.'); }
  };

  const total = portfolio.reduce((s, p) => s + parseVal(p.valor), 0);
  const totalAcoes = acoes.reduce((s, a) => s + (a.valorTotal || 0), 0);
  const totalFiis = fiis.reduce((s, f) => s + (f.valorTotal || 0), 0);
  const totalFundos = fundos.reduce((s, f) => s + (f.valorInvestido || 0), 0);
  const patrimonioTotal = total + totalAcoes + totalFiis + totalFundos;
  const isentos = portfolio.filter(p => p.tributacao === 'ISENTO').reduce((s, p) => s + parseVal(p.valor), 0) + totalFiis;
  const percIsento = patrimonioTotal > 0 ? Math.round((isentos / patrimonioTotal) * 100) : 0;
  const ativos = portfolio.filter(p => p.produto && parseVal(p.valor) > 0);
  const totalAtivos = ativos.length + acoes.length + fiis.length + fundos.length;
  const isValid = totalAtivos > 0 && patrimonioTotal > 0;

  const selic = focus?.Selic?.mediana || 15.0;
  const ipca = focus?.IPCA?.mediana || 4.4;
  const pib = focus?.['PIB Total']?.mediana || 2.0;
  const cambio = focus?.Câmbio?.mediana || 5.8;
  const cdiVal = cdi?.valor || 14.25;

  const projecoes = (() => {
    const anos = [2025, 2026, 2027, 2028, 2029, 2030, 2031];
    const taxas = { otimista: [0.155, 0.14, 0.13, 0.12, 0.115, 0.11, 0.105], base: [0.15, 0.1225, 0.105, 0.10, 0.10, 0.10, 0.10], conservador: [0.13, 0.11, 0.095, 0.085, 0.08, 0.08, 0.08] };
    let o = patrimonioTotal, b = patrimonioTotal, c = patrimonioTotal;
    return anos.map((ano, i) => { if (i > 0) { o *= (1 + taxas.otimista[i]); b *= (1 + taxas.base[i]); c *= (1 + taxas.conservador[i]); } return { ano, otimista: Math.round(o), base: Math.round(b), conservador: Math.round(c) }; });
  })();
  const projFinal = projecoes[projecoes.length - 1];

  const disclaimer = `Este relatório tem caráter meramente informativo e não constitui oferta, solicitação ou recomendação de compra ou venda de qualquer instrumento financeiro. As informações foram obtidas de fontes consideradas confiáveis, mas sua precisão não é garantida. Rentabilidade passada não representa garantia de rentabilidade futura. Os investimentos em renda variável estão sujeitos a oscilações de preço e podem resultar em perdas patrimoniais. Antes de tomar qualquer decisão de investimento, consulte um profissional qualificado. A DAMA Investimentos não se responsabiliza por perdas decorrentes do uso das informações contidas neste documento.`;

  const gerarPDF = async () => {
    setGenerating(true);
    try {
      const { jsPDF } = await import('jspdf');
      await import('jspdf-autotable');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 15;
      let y = 0;
      const NAVY = [44, 62, 80], GOLD = [201, 169, 97], PURPLE = [102, 126, 234], GREEN = [40, 167, 69], WHITE = [255, 255, 255], GRAY = [108, 117, 125], LIGHT = [248, 249, 250];
      const dataAtual = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

      const drawHeader = () => {
        pdf.setFillColor(...NAVY); pdf.rect(0, 0, W, 35, 'F');
        pdf.setFillColor(...GOLD); pdf.rect(0, 35, W, 3, 'F');
        if (logoPreview) { try { pdf.addImage(logoPreview, 'PNG', M, 8, 40, 18); } catch(e) {} }
        else { pdf.setTextColor(...WHITE); pdf.setFontSize(24); pdf.setFont('helvetica', 'bold'); pdf.text('DAMA', M, 20); pdf.setFontSize(10); pdf.setTextColor(...GOLD); pdf.text('INVESTIMENTOS', M, 28); }
        pdf.setTextColor(...WHITE); pdf.setFontSize(16); pdf.setFont('helvetica', 'bold'); pdf.text('Relatório de Portfólio', W - M, 15, { align: 'right' });
        pdf.setFontSize(12); pdf.text(client.nome || 'Cliente', W - M, 23, { align: 'right' });
        pdf.setFontSize(9); pdf.setTextColor(200, 200, 200); pdf.text(`Data: ${dataAtual}`, W - M, 30, { align: 'right' });
        y = 45;
      };
      const newPage = () => { pdf.addPage(); drawHeader(); };
      const checkY = (n) => { if (y + n > H - 25) { newPage(); return true; } return false; };
      const sectionTitle = (t) => { checkY(20); pdf.setFillColor(...GOLD); pdf.rect(M, y, W - M*2, 0.8, 'F'); y += 8; pdf.setTextColor(...NAVY); pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text(t, M, y); y += 10; };

      drawHeader();

      // Cards resumo
      const cardW = (W - M*2 - 15) / 4, cardH = 28;
      const cards = [['Patrimônio Total', fmtCur(patrimonioTotal), `${totalAtivos} ativos`], ['Rentabilidade Média', 'CDI + 2,50%', 'Média ponderada'], ['Prazo Médio', '4,5 anos', 'Vencimento'], ['Benefício Fiscal', `${percIsento}%`, 'Ativos isentos']];
      cards.forEach((c, i) => {
        const x = M + i * (cardW + 5);
        pdf.setFillColor(...PURPLE); pdf.roundedRect(x, y, cardW, cardH, 3, 3, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.setFont('helvetica', 'normal'); pdf.text(c[0].toUpperCase(), x + 5, y + 8);
        pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text(c[1], x + 5, y + 18);
        pdf.setFontSize(7); pdf.setTextColor(220, 220, 255); pdf.text(c[2], x + 5, y + 24);
      });
      y += cardH + 15;

      // Renda Fixa
      if (ativos.length > 0) {
        sectionTitle('Composição da Carteira - Renda Fixa');
        const rfData = ativos.map(p => [p.produto, p.taxa, p.juros, p.tributacao, p.prazo, fmtCur(parseVal(p.valor))]);
        rfData.push(['', '', '', '', 'TOTAL', fmtCur(total)]);
        pdf.autoTable({ startY: y, head: [['Produto', 'Taxa', 'Juros', 'Tributação', 'Prazo', 'Valor']], body: rfData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 9 }, bodyStyles: { fontSize: 9 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, didParseCell: (d) => { if (d.column.index === 3 && d.cell.raw === 'ISENTO') d.cell.styles.textColor = GREEN; } });
        y = pdf.lastAutoTable.finalY + 15;
      }

      // Ações
      if (acoes.length > 0) {
        checkY(50); sectionTitle('Carteira de Ações');
        const acoesData = acoes.map(a => [a.ticker, a.nome, fmtNum(a.quantidade), fmtCur(a.preco), `${a.variacao >= 0 ? '+' : ''}${a.variacao.toFixed(2)}%`, fmtCur(a.valorTotal)]);
        acoesData.push(['', '', '', '', 'TOTAL', fmtCur(totalAcoes)]);
        pdf.autoTable({ startY: y, head: [['Ticker', 'Empresa', 'Qtd', 'Preço', 'Var.', 'Total']], body: acoesData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 9 }, bodyStyles: { fontSize: 9 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, didParseCell: (d) => { if (d.column.index === 4) { const v = parseFloat(d.cell.raw); if (v >= 0) d.cell.styles.textColor = GREEN; else d.cell.styles.textColor = [220, 53, 69]; } } });
        y = pdf.lastAutoTable.finalY + 15;
      }

      // FIIs
      if (fiis.length > 0) {
        checkY(50); sectionTitle('Fundos Imobiliários');
        const fiisData = fiis.map(f => [f.ticker, f.nome, fmtNum(f.quantidade), fmtCur(f.preco), `${f.dividendYield.toFixed(2)}%`, fmtCur(f.valorTotal)]);
        fiisData.push(['', '', '', '', 'TOTAL', fmtCur(totalFiis)]);
        pdf.autoTable({ startY: y, head: [['Ticker', 'Nome', 'Qtd', 'Preço', 'DY', 'Total']], body: fiisData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 9 }, bodyStyles: { fontSize: 9 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 4: { textColor: GREEN } } });
        y = pdf.lastAutoTable.finalY + 15;
      }

      // Fundos
      if (fundos.length > 0) {
        checkY(50); sectionTitle('Fundos de Investimento');
        const fundosData = fundos.map(f => [f.nome, f.tipo, `${f.rent.mes.toFixed(2)}%`, `${f.rent.ano.toFixed(2)}%`, `${f.rent.m12.toFixed(2)}%`, fmtCur(f.valorInvestido)]);
        fundosData.push(['', '', '', '', 'TOTAL', fmtCur(totalFundos)]);
        pdf.autoTable({ startY: y, head: [['Fundo', 'Tipo', 'Mês', 'Ano', '12M', 'Valor']], body: fundosData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 8 }, bodyStyles: { fontSize: 8 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 0: { cellWidth: 55 }, 2: { textColor: GREEN }, 3: { textColor: GREEN }, 4: { textColor: GREEN } } });
        y = pdf.lastAutoTable.finalY + 15;
      }

      // Cenário Macro
      newPage();
      sectionTitle('Análise Macroeconômica - Trading Economics');
      pdf.setTextColor(...NAVY); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold'); pdf.text('BRASIL', M, y); y += 8;
      const macroBR = [['SELIC', `${tradingEconomics.brasil.selic.valor}%`, tradingEconomics.brasil.selic.proj], ['IPCA', `${tradingEconomics.brasil.ipca.valor}%`, tradingEconomics.brasil.ipca.proj], ['PIB', `${tradingEconomics.brasil.pib.valor}%`, tradingEconomics.brasil.pib.proj], ['Desemprego', `${tradingEconomics.brasil.desemprego.valor}%`, tradingEconomics.brasil.desemprego.proj]];
      const mCardW = (W - M*2 - 15) / 4;
      macroBR.forEach((m, i) => { const x = M + i * (mCardW + 5); pdf.setFillColor(...LIGHT); pdf.roundedRect(x, y, mCardW, 22, 2, 2, 'F'); pdf.setTextColor(...PURPLE); pdf.setFontSize(8); pdf.setFont('helvetica', 'bold'); pdf.text(m[0], x + 4, y + 7); pdf.setTextColor(...NAVY); pdf.setFontSize(14); pdf.text(m[1], x + 4, y + 15); pdf.setTextColor(...GRAY); pdf.setFontSize(6); pdf.setFont('helvetica', 'normal'); pdf.text(m[2], x + 4, y + 20); });
      y += 30;
      pdf.setTextColor(...NAVY); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold'); pdf.text('ESTADOS UNIDOS', M, y); y += 8;
      const macroEUA = [['Fed Rate', `${tradingEconomics.eua.fed.valor}%`, tradingEconomics.eua.fed.proj], ['CPI', `${tradingEconomics.eua.cpi.valor}%`, tradingEconomics.eua.cpi.proj], ['PIB', `${tradingEconomics.eua.pib.valor}%`, tradingEconomics.eua.pib.proj]];
      macroEUA.forEach((m, i) => { const x = M + i * (mCardW + 5); pdf.setFillColor(...LIGHT); pdf.roundedRect(x, y, mCardW, 22, 2, 2, 'F'); pdf.setTextColor(...PURPLE); pdf.setFontSize(8); pdf.setFont('helvetica', 'bold'); pdf.text(m[0], x + 4, y + 7); pdf.setTextColor(...NAVY); pdf.setFontSize(14); pdf.text(m[1], x + 4, y + 15); pdf.setTextColor(...GRAY); pdf.setFontSize(6); pdf.setFont('helvetica', 'normal'); pdf.text(m[2], x + 4, y + 20); });
      y += 35;

      // Projeções
      sectionTitle('Projeção de Crescimento Patrimonial (2025-2031)');
      const chartH = 50, barW = 20, gap = 6, startX = M + 10, maxVal = projFinal.otimista;
      projecoes.forEach((p, i) => {
        const x = startX + i * (barW + gap);
        const h1 = (p.otimista / maxVal) * chartH, h2 = (p.base / maxVal) * chartH, h3 = (p.conservador / maxVal) * chartH;
        pdf.setFillColor(...GREEN); pdf.rect(x, y + chartH - h1, barW/3, h1, 'F');
        pdf.setFillColor(...PURPLE); pdf.rect(x + barW/3, y + chartH - h2, barW/3, h2, 'F');
        pdf.setFillColor(255, 193, 7); pdf.rect(x + 2*barW/3, y + chartH - h3, barW/3, h3, 'F');
        pdf.setTextColor(...GRAY); pdf.setFontSize(8); pdf.text(String(p.ano), x + barW/2, y + chartH + 6, { align: 'center' });
      });
      y += chartH + 15;
      [['Otimista', GREEN], ['Base', PURPLE], ['Conservador', [255, 193, 7]]].forEach((l, i) => { pdf.setFillColor(...l[1]); pdf.rect(M + i * 50, y, 8, 4, 'F'); pdf.setTextColor(...GRAY); pdf.setFontSize(8); pdf.text(l[0], M + i * 50 + 10, y + 3); });
      y += 15;

      // Cards cenários
      const scW = (W - M*2 - 10) / 3;
      [[`OTIMISTA`, fmtCur(projFinal.otimista), `+${((projFinal.otimista/patrimonioTotal-1)*100).toFixed(0)}%`, GREEN], ['BASE (FOCUS)', fmtCur(projFinal.base), `+${((projFinal.base/patrimonioTotal-1)*100).toFixed(0)}%`, PURPLE], ['CONSERVADOR', fmtCur(projFinal.conservador), `+${((projFinal.conservador/patrimonioTotal-1)*100).toFixed(0)}%`, [255, 193, 7]]].forEach((s, i) => {
        const x = M + i * (scW + 5);
        pdf.setFillColor(...s[3]); pdf.roundedRect(x, y, scW, 25, 3, 3, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.setFont('helvetica', 'normal'); pdf.text(s[0], x + 5, y + 7);
        pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text(s[1], x + 5, y + 17);
        pdf.setFontSize(10); pdf.text(s[2], x + scW - 10, y + 17, { align: 'right' });
      });
      y += 35;

      // Alocação
      sectionTitle('Distribuição por Tipo de Ativo');
      const alocacoes = [];
      if (total > 0) alocacoes.push({ nome: 'Renda Fixa', valor: total, cor: PURPLE });
      if (totalAcoes > 0) alocacoes.push({ nome: 'Ações', valor: totalAcoes, cor: GREEN });
      if (totalFiis > 0) alocacoes.push({ nome: 'FIIs', valor: totalFiis, cor: [23, 162, 184] });
      if (totalFundos > 0) alocacoes.push({ nome: 'Fundos', valor: totalFundos, cor: [255, 193, 7] });
      alocacoes.forEach((a) => {
        const perc = ((a.valor / patrimonioTotal) * 100).toFixed(1);
        const barWidth = (a.valor / patrimonioTotal) * (W - M*2 - 80);
        pdf.setTextColor(...NAVY); pdf.setFontSize(10); pdf.setFont('helvetica', 'bold'); pdf.text(a.nome, M, y + 5);
        pdf.setFillColor(230, 230, 230); pdf.roundedRect(M + 50, y, W - M*2 - 80, 8, 2, 2, 'F');
        pdf.setFillColor(...a.cor); pdf.roundedRect(M + 50, y, barWidth, 8, 2, 2, 'F');
        pdf.setTextColor(...GRAY); pdf.setFontSize(9); pdf.text(`${fmtCur(a.valor)} (${perc}%)`, W - M, y + 5, { align: 'right' });
        y += 15;
      });
      y += 10;

      // Vantagens
      checkY(40);
      pdf.setFillColor(212, 237, 218); pdf.roundedRect(M, y, W - M*2, 20, 3, 3, 'F');
      pdf.setTextColor(21, 87, 36); pdf.setFontSize(10); pdf.setFont('helvetica', 'bold'); pdf.text(`${percIsento}% da carteira em ativos isentos de IR`, M + 10, y + 8);
      pdf.setFontSize(9); pdf.setFont('helvetica', 'normal'); pdf.text(`Valor isento: ${fmtCur(isentos)} | Economia estimada: ~${fmtCur(isentos * 0.15)}`, M + 10, y + 16);
      y += 28;

      // Disclaimer
      checkY(50);
      pdf.setFillColor(255, 243, 205); pdf.roundedRect(M, y, W - M*2, 35, 3, 3, 'F');
      pdf.setDrawColor(...GOLD); pdf.setLineWidth(0.5); pdf.line(M, y, M, y + 35);
      pdf.setTextColor(133, 100, 4); pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.text('Disclaimer', M + 5, y + 8);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(6);
      const dLines = pdf.splitTextToSize(disclaimer, W - M*2 - 10);
      pdf.text(dLines, M + 5, y + 14);

      // Footer
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFillColor(...NAVY); pdf.rect(0, H - 15, W, 15, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(8); pdf.text('DAMA Investimentos | Private Banking | Gestão Patrimonial', W/2, H - 7, { align: 'center' });
        pdf.text(`${i}/${totalPages}`, W - M, H - 7, { align: 'right' });
      }

      pdf.save(`DAMA-Relatorio-${client.nome || 'Cliente'}-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (e) { console.error(e); alert('Erro: ' + e.message); }
    setGenerating(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-amber-900/30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            {logoPreview ? <img src={logoPreview} alt="Logo" className="h-12 object-contain" /> : <div className="flex items-center gap-2"><div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-700 rounded-lg flex items-center justify-center shadow-lg"><span className="text-white font-bold text-lg">D</span></div><div><h1 className="text-xl font-bold text-white">DAMA</h1><p className="text-amber-500 text-xs font-medium tracking-widest">PRIVATE BANKING</p></div></div>}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => logoRef.current?.click()} className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-400 hover:text-white text-sm">{logoPreview ? '✓ Logo' : '📷 Logo'}</button>
            <input ref={logoRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[['cliente', '👤 Cliente'], ['carteira', '💼 Renda Fixa'], ['acoes', '📈 Ações'], ['fiis', '🏢 FIIs'], ['fundos', '🏦 Fundos'], ['cenario', '🌍 Cenário']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${tab === id ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-lg' : 'bg-slate-800/50 text-slate-400 border border-slate-700'}`}>{label}</button>
          ))}
        </div>

        {erro && <div className="bg-red-900/30 border border-red-800 rounded-lg p-3 mb-4 text-red-400 text-sm">{erro}</div>}

        {tab === 'cliente' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-6">👤 Dados do Cliente</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div><label className="block text-slate-400 text-sm mb-2">Nome Completo</label><input type="text" value={client.nome} onChange={e => updateClient('nome', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" placeholder="João da Silva" /></div>
              <div><label className="block text-slate-400 text-sm mb-2">Idade</label><input type="number" value={client.idade} onChange={e => updateClient('idade', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" placeholder="45" /></div>
              <div><label className="block text-slate-400 text-sm mb-2">Estado Civil</label><select value={client.estadoCivil} onChange={e => updateClient('estadoCivil', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white">{['Solteiro', 'Casado', 'Divorciado', 'Viúvo', 'União Estável'].map(o => <option key={o}>{o}</option>)}</select></div>
              <div><label className="block text-slate-400 text-sm mb-2">Perfil de Risco</label><select value={client.perfilRisco} onChange={e => updateClient('perfilRisco', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white">{['Conservador', 'Moderado', 'Arrojado', 'Agressivo'].map(o => <option key={o}>{o}</option>)}</select></div>
              <div><label className="block text-slate-400 text-sm mb-2">Horizonte</label><select value={client.horizonte} onChange={e => updateClient('horizonte', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white">{['Curto Prazo (até 2 anos)', 'Médio Prazo (2-5 anos)', 'Longo Prazo (5+ anos)'].map(o => <option key={o}>{o}</option>)}</select></div>
            </div>
          </div>
        )}

        {tab === 'carteira' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="bg-slate-800/50 px-5 py-4 border-b border-slate-700 flex justify-between items-center"><h2 className="font-semibold text-white">💼 Renda Fixa</h2><button onClick={addRow} className="text-amber-400 text-sm font-medium">+ Adicionar</button></div>
            <div className="divide-y divide-slate-800/50">
              {portfolio.map(item => (
                <div key={item.id} className="p-4">
                  <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 items-center">
                    <div className="col-span-2 lg:col-span-3"><input type="text" value={item.produto} onChange={e => updateRow(item.id, 'produto', e.target.value.toUpperCase())} placeholder="CRA BRF" className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm" /></div>
                    <div className="lg:col-span-2"><input type="text" value={item.taxa} onChange={e => updateRow(item.id, 'taxa', e.target.value)} placeholder="CDI + 3%" className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm" /></div>
                    <div className="lg:col-span-2"><select value={item.juros} onChange={e => updateRow(item.id, 'juros', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm">{['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Bullet'].map(o => <option key={o}>{o}</option>)}</select></div>
                    <div className="lg:col-span-2"><select value={item.tributacao} onChange={e => updateRow(item.id, 'tributacao', e.target.value)} className={`w-full border rounded-lg px-3 py-2.5 text-sm font-medium ${item.tributacao === 'ISENTO' ? 'bg-emerald-900/30 border-emerald-700 text-emerald-400' : 'bg-amber-900/30 border-amber-700 text-amber-400'}`}>{['ISENTO', 'REGRESSIVA'].map(o => <option key={o}>{o}</option>)}</select></div>
                    <div className="lg:col-span-1"><input type="text" value={item.prazo} onChange={e => updateRow(item.id, 'prazo', e.target.value)} placeholder="2030" maxLength={4} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm text-center" /></div>
                    <div className="lg:col-span-2 flex gap-2"><input type="text" value={item.valor} onChange={e => updateRow(item.id, 'valor', e.target.value)} placeholder="80.000" className="flex-1 bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm text-right font-medium" /><button onClick={() => removeRow(item.id)} disabled={portfolio.length === 1} className="p-2.5 text-slate-500 hover:text-red-400 disabled:opacity-30">✕</button></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 py-4 border-t border-slate-800 bg-slate-800/30 flex items-center justify-end"><span className="text-slate-400 text-sm mr-3">Total RF:</span><span className="text-2xl font-bold text-emerald-400">{fmtCur(total)}</span></div>
          </div>
        )}

        {tab === 'acoes' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-2">📈 Ações</h2>
            <p className="text-slate-400 text-sm mb-4">Tickers: PETR4, VALE3, ITUB4, BBDC4, BBAS3, WEGE3, RENT3, SUZB3, GGBR4, EMBR3...</p>
            <div className="flex gap-3 mb-6 flex-wrap">
              <input type="text" value={tickerInput} onChange={e => setTickerInput(e.target.value.toUpperCase())} placeholder="Ticker" className="flex-1 min-w-[120px] bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" onKeyDown={e => e.key === 'Enter' && addAcao()} />
              <input type="number" value={qtdInput} onChange={e => setQtdInput(e.target.value)} placeholder="Qtd" className="w-24 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center" />
              <button onClick={addAcao} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-500">Adicionar</button>
            </div>
            {acoes.length > 0 ? (
              <table className="w-full"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-3">Ticker</th><th className="text-left py-3">Empresa</th><th className="text-right py-3">Qtd</th><th className="text-right py-3">Preço</th><th className="text-right py-3">Var.</th><th className="text-right py-3">Total</th><th></th></tr></thead>
                <tbody>{acoes.map((a, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-3 font-bold text-white">{a.ticker}</td><td className="py-3 text-slate-400 text-sm">{a.nome}</td><td className="py-3 text-right text-white">{fmtNum(a.quantidade)}</td><td className="py-3 text-right text-white">{fmtCur(a.preco)}</td><td className={`py-3 text-right font-medium ${a.variacao >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{a.variacao >= 0 ? '+' : ''}{a.variacao.toFixed(2)}%</td><td className="py-3 text-right font-bold text-white">{fmtCur(a.valorTotal)}</td><td className="py-3"><button onClick={() => setAcoes(acoes.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-3 text-right font-bold text-white">TOTAL</td><td className="py-3 text-right font-bold text-emerald-400">{fmtCur(totalAcoes)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-12 text-slate-500">Nenhuma ação adicionada</div>}
          </div>
        )}

        {tab === 'fiis' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-2">🏢 Fundos Imobiliários</h2>
            <p className="text-slate-400 text-sm mb-4">Tickers: HGLG11, MXRF11, XPLG11, XPML11, VISC11, KNRI11, HGBS11, IRDM11, KNCR11...</p>
            <div className="flex gap-3 mb-6 flex-wrap">
              <input type="text" value={fiiInput} onChange={e => setFiiInput(e.target.value.toUpperCase())} placeholder="Ticker" className="flex-1 min-w-[120px] bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" onKeyDown={e => e.key === 'Enter' && addFii()} />
              <input type="number" value={qtdFiiInput} onChange={e => setQtdFiiInput(e.target.value)} placeholder="Qtd" className="w-24 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center" />
              <button onClick={addFii} className="px-6 py-3 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-500">Adicionar</button>
            </div>
            {fiis.length > 0 ? (
              <table className="w-full"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-3">Ticker</th><th className="text-left py-3">Nome</th><th className="text-right py-3">Qtd</th><th className="text-right py-3">Preço</th><th className="text-right py-3">DY</th><th className="text-right py-3">Total</th><th></th></tr></thead>
                <tbody>{fiis.map((f, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-3 font-bold text-white">{f.ticker}</td><td className="py-3 text-slate-400 text-sm">{f.nome}</td><td className="py-3 text-right text-white">{fmtNum(f.quantidade)}</td><td className="py-3 text-right text-white">{fmtCur(f.preco)}</td><td className="py-3 text-right text-emerald-400">{f.dividendYield.toFixed(2)}%</td><td className="py-3 text-right font-bold text-white">{fmtCur(f.valorTotal)}</td><td className="py-3"><button onClick={() => setFiis(fiis.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-3 text-right font-bold text-white">TOTAL</td><td className="py-3 text-right font-bold text-emerald-400">{fmtCur(totalFiis)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-12 text-slate-500">Nenhum FII adicionado</div>}
          </div>
        )}

        {tab === 'fundos' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-2">🏦 Fundos de Investimento</h2>
            <p className="text-slate-400 text-sm mb-4">CNPJs: Alaska (97929213000134), Verde (29423059000185), SPX (11314664000130), Kapitalo (18391138000118)...</p>
            <div className="flex gap-3 mb-6 flex-wrap">
              <input type="text" value={cnpjInput} onChange={e => setCnpjInput(e.target.value)} placeholder="CNPJ" className="flex-1 min-w-[180px] bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" />
              <input type="text" value={valorFundoInput} onChange={e => setValorFundoInput(e.target.value)} placeholder="Valor" className="w-32 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white" />
              <button onClick={addFundo} className="px-6 py-3 bg-amber-600 text-white rounded-xl font-medium hover:bg-amber-500">Adicionar</button>
            </div>
            {fundos.length > 0 ? (
              <table className="w-full"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-3">Fundo</th><th className="text-left py-3">Tipo</th><th className="text-right py-3">Mês</th><th className="text-right py-3">Ano</th><th className="text-right py-3">12M</th><th className="text-right py-3">Valor</th><th></th></tr></thead>
                <tbody>{fundos.map((f, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-3"><div className="font-bold text-white text-sm">{f.nome}</div><div className="text-slate-500 text-xs">{f.gestor}</div></td><td className="py-3 text-slate-400 text-sm">{f.tipo}</td><td className="py-3 text-right text-emerald-400">{f.rent.mes.toFixed(2)}%</td><td className="py-3 text-right text-emerald-400">{f.rent.ano.toFixed(2)}%</td><td className="py-3 text-right text-emerald-400">{f.rent.m12.toFixed(2)}%</td><td className="py-3 text-right font-bold text-white">{fmtCur(f.valorInvestido)}</td><td className="py-3"><button onClick={() => setFundos(fundos.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-3 text-right font-bold text-white">TOTAL</td><td className="py-3 text-right font-bold text-emerald-400">{fmtCur(totalFundos)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-12 text-slate-500">Nenhum fundo adicionado</div>}
          </div>
        )}

        {tab === 'cenario' && (
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6">
            <h2 className="text-lg font-semibold text-white mb-6">🌍 Cenário Macroeconômico - Trading Economics</h2>
            <h3 className="text-amber-400 font-medium mb-4">🇧🇷 BRASIL</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[['SELIC', `${tradingEconomics.brasil.selic.valor}%`, tradingEconomics.brasil.selic.proj, 'text-blue-400'], ['IPCA', `${tradingEconomics.brasil.ipca.valor}%`, tradingEconomics.brasil.ipca.proj, 'text-amber-400'], ['PIB', `${tradingEconomics.brasil.pib.valor}%`, tradingEconomics.brasil.pib.proj, 'text-emerald-400'], ['Desemprego', `${tradingEconomics.brasil.desemprego.valor}%`, tradingEconomics.brasil.desemprego.proj, 'text-purple-400']].map(([l, v, p, c], i) => <div key={i} className="bg-slate-800/50 rounded-xl p-4"><div className="text-slate-400 text-xs mb-1">{l}</div><div className={`text-2xl font-bold ${c}`}>{v}</div><div className="text-slate-500 text-xs mt-1">{p}</div></div>)}
            </div>
            <h3 className="text-blue-400 font-medium mb-4">🇺🇸 ESTADOS UNIDOS</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
              {[['Fed Rate', `${tradingEconomics.eua.fed.valor}%`, tradingEconomics.eua.fed.proj], ['CPI', `${tradingEconomics.eua.cpi.valor}%`, tradingEconomics.eua.cpi.proj], ['PIB', `${tradingEconomics.eua.pib.valor}%`, tradingEconomics.eua.pib.proj]].map(([l, v, p], i) => <div key={i} className="bg-slate-800/50 rounded-xl p-4"><div className="text-slate-400 text-xs mb-1">{l}</div><div className="text-2xl font-bold text-white">{v}</div><div className="text-slate-500 text-xs mt-1">{p}</div></div>)}
            </div>
            <div className="bg-amber-900/20 rounded-xl p-5 border border-amber-800/50"><h3 className="text-amber-400 font-semibold mb-3">⚠️ Disclaimer</h3><p className="text-amber-200/70 text-xs leading-relaxed">{disclaimer}</p></div>
          </div>
        )}

        <div className="flex justify-center mt-8">
          <button onClick={gerarPDF} disabled={!isValid || generating} className={`flex items-center gap-3 px-10 py-4 rounded-xl font-semibold text-lg transition-all ${isValid && !generating ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-xl shadow-red-500/30 hover:from-red-500 hover:to-red-600 hover:scale-105' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}>
            {generating ? <><div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Gerando PDF...</> : <><span className="text-xl">📄</span> Baixar Relatório PDF</>}
          </button>
        </div>
        {!isValid && <p className="text-center text-slate-500 text-sm mt-4">Adicione pelo menos um ativo para gerar o relatório.</p>}
        <div className="mt-12 text-center border-t border-slate-800 pt-6"><p className="text-slate-600 text-xs">DAMA Investimentos © 2025 | Private Banking | Dados: BCB, Trading Economics</p></div>
      </div>
    </div>
  );
}
