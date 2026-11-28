// Regras da encomenda e ligação com o formulário.
const WHATSAPP_PADARIA = '5532988123625';
const PRAZO_DIAS = 2;

// Data no formato AAAA-MM-DD, no horário do aparelho (toISOString usaria UTC).
function dataMinima(hoje) {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + PRAZO_DIAS);
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

function dataExiste(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(texto);
}

function validar(p, hoje) {
  const erros = {};
  const digitos = p.telefone.replace(/\D/g, '');
  if (!p.nome.trim()) erros.nome = 'Escreva seu nome.';
  if (digitos.length < 10 || digitos.length > 13) erros.telefone = 'Escreva o telefone com DDD.';
  if (!p.sabor) erros.sabor = 'Escolha o sabor.';
  if (!p.tamanho) erros.tamanho = 'Escolha o tamanho.';
  if (!dataExiste(p.data)) erros.data = 'Escolha a data de retirada.';
  else if (p.data < dataMinima(hoje)) {
    erros.data = `A encomenda precisa de ${PRAZO_DIAS} dias de antecedência.`;
  }
  return erros;
}

// Pares [rótulo, valor] usados no resumo da tela e na mensagem.
function itensResumo(p) {
  const itens = [
    ['Nome', p.nome.trim()],
    ['Telefone', p.telefone.trim()],
    ['Sabor', p.sabor],
    ['Tamanho', p.tamanho],
    ['Retirada na loja', p.data.split('-').reverse().join('/')],
  ];
  if (p.observacoes.trim()) itens.push(['Observações', p.observacoes.trim()]);
  return itens;
}

function montarMensagem(p) {
  return [
    'Olá! Quero encomendar um bolo.',
    '',
    ...itensResumo(p).map(([rotulo, valor]) => `${rotulo}: ${valor}`),
    '',
    'Pagamento na retirada.',
  ].join('\n');
}

function linkWhatsApp(p) {
  return `https://wa.me/${WHATSAPP_PADARIA}?text=${encodeURIComponent(montarMensagem(p))}`;
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('encomenda');
  const campos = ['nome', 'telefone', 'sabor', 'tamanho', 'data', 'observacoes'];
  const atualizarMinimo = () => { form.elements.data.min = dataMinima(new Date()); };
  atualizarMinimo();
  form.elements.data.addEventListener('focus', atualizarMinimo);

  const resumo = document.getElementById('resumo');
  const titulo = document.getElementById('resumo-titulo');

  // Lê o formulário, mostra os erros e devolve o pedido só se estiver válido.
  function lerPedido() {
    const pedido = Object.fromEntries(campos.map((c) => [c, form.elements[c].value]));
    const erros = validar(pedido, new Date());
    for (const campo of campos.slice(0, -1)) {
      document.getElementById(`erro-${campo}`).textContent = erros[campo] || '';
      const alvo = campo === 'tamanho' ? document.getElementById('tamanho') : form.elements[campo];
      alvo.setAttribute('aria-invalid', String(Boolean(erros[campo])));
    }
    const primeiro = Object.keys(erros)[0];
    if (primeiro) {
      const alvo = form.elements[primeiro];
      (primeiro === 'tamanho' ? alvo[0] : alvo).focus();
      return null;
    }
    return pedido;
  }

  function mostrarResumo(visivel) {
    form.hidden = visivel;
    resumo.hidden = !visivel;
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const pedido = lerPedido();
    if (!pedido) return;
    document.getElementById('resumo-itens').replaceChildren(
      ...itensResumo(pedido).flatMap(([rotulo, valor]) => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = rotulo;
        dd.textContent = valor;
        return [dt, dd];
      }),
    );
    mostrarResumo(true);
    titulo.focus();
  });

  document.getElementById('editar').addEventListener('click', () => {
    mostrarResumo(false);
    form.elements.nome.focus();
  });

  document.getElementById('confirmar').addEventListener('click', () => {
    // Valida de novo: o prazo pode ter vencido com o resumo aberto.
    mostrarResumo(false);
    const pedido = lerPedido();
    if (!pedido) return;
    mostrarResumo(true);
    // Navegar na mesma aba evita o bloqueio de pop-up no celular.
    window.location.href = linkWhatsApp(pedido);
  });
}

if (typeof module !== 'undefined') {
  module.exports = { dataMinima, validar, itensResumo, montarMensagem, linkWhatsApp };
}
