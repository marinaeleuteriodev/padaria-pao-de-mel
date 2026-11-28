const test = require('node:test');
const assert = require('node:assert');
const e = require('../encomenda.js');

const hoje = new Date(2026, 10, 28, 23, 30);
const ok = { nome: 'Ana', telefone: '(32) 99999-0000', sabor: 'Fubá', tamanho: 'M', data: '2026-11-30', observacoes: '' };

test('data mínima é hoje + 2 dias, no horário local', () => {
  assert.strictEqual(e.dataMinima(hoje), '2026-11-30');
  assert.strictEqual(e.dataMinima(new Date(2026, 11, 31)), '2027-01-02');
});
test('pedido completo não tem erros', () => assert.deepStrictEqual(e.validar(ok, hoje), {}));
test('campos obrigatórios', () => {
  const erros = e.validar({ nome: '  ', telefone: '', sabor: '', tamanho: '', data: '', observacoes: '' }, hoje);
  assert.deepStrictEqual(Object.keys(erros), ['nome', 'telefone', 'sabor', 'tamanho', 'data']);
});
test('recusa data antes do prazo ou inexistente', () => {
  for (const data of ['2026-11-29', '2026-02-30', '2027-02-30', 'abc'])
    assert.ok(e.validar({ ...ok, data }, hoje).data, data);
});
test('telefone precisa de DDD', () => {
  assert.ok(e.validar({ ...ok, telefone: '99999-0000' }, hoje).telefone);
  assert.ok(!e.validar({ ...ok, telefone: '32 3333-4444' }, hoje).telefone);
});
test('link leva ao número da padaria com a mensagem codificada', () => {
  const url = new URL(e.linkWhatsApp({ ...ok, observacoes: 'Escrever "Parabéns" & vela #1' }));
  assert.strictEqual(url.origin + url.pathname, 'https://wa.me/5532988123625');
  const texto = url.searchParams.get('text');
  for (const parte of ['Ana', '(32) 99999-0000', 'Fubá', 'Tamanho: M', '30/11/2026', '& vela #1', 'Pagamento na retirada'])
    assert.ok(texto.includes(parte), parte);
});
test('sem observações, a linha não aparece', () => assert.ok(!e.montarMensagem(ok).includes('Observações')));
test('resumo mostra os dados do pedido com a data em dd/mm/aaaa', () => {
  assert.deepStrictEqual(e.itensResumo({ ...ok, nome: ' Ana ', observacoes: ' Sem lactose ' }), [
    ['Nome', 'Ana'], ['Telefone', '(32) 99999-0000'], ['Sabor', 'Fubá'], ['Tamanho', 'M'],
    ['Retirada na loja', '30/11/2026'], ['Observações', 'Sem lactose'],
  ]);
});
test('resumo sem observações não mostra a linha', () => {
  assert.ok(!e.itensResumo({ ...ok, observacoes: '  ' }).some(([rotulo]) => rotulo === 'Observações'));
});
