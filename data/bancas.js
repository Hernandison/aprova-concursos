/* BANCAS — para adicionar uma banca, copie um bloco e ajuste.
   formato: "ce" (certo/errado) ou "me" (múltipla escolha)
   penalidade: quantos pontos cada erro desconta (Cebraspe = 1; demais = 0) */
Portal.banca({
  id: "cebraspe", nome: "Cebraspe", formato: "ce", penalidade: 1,
  estilo: "Itens de certo ou errado. Cada erro anula um acerto; item em branco vale zero. Vale a pena deixar em branco quando não souber."
});
Portal.banca({
  id: "fgv", nome: "FGV", formato: "me", alternativas: 5, penalidade: 0,
  estilo: "Múltipla escolha com cinco alternativas (A a E). Enunciados longos, casos práticos e alternativas muito parecidas entre si."
});
Portal.banca({
  id: "cesgranrio", nome: "Cesgranrio", formato: "me", alternativas: 5, penalidade: 0,
  estilo: "Múltipla escolha com cinco alternativas (A a E). Cobrança direta, com cálculo e situações do dia a dia bancário."
});
