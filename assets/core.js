/* Núcleo: registra bancas, concursos, provas. Carregado antes dos arquivos de /data. */
window.Portal = {
  config: { nome: "Aprova", repo: "Hernandison/aprova-concursos" },
  bancas: {}, concursos: {}, ordem: [], provas: [],
  banca: function (b) { this.bancas[b.id] = b; },
  porques: {},
  porque: function (o) { Object.assign(this.porques, o); },
  prova: function (p) { this.provas = this.provas.filter(function (x) { return x.id !== p.id; }); this.provas.push(p); },
  concurso: function (c) {
    var lista = [];
    (c.disciplinas || []).forEach(function (d) {
      ((c.questoes || {})[d.id] || []).forEach(function (q, i) {
        var item = Object.assign({}, q);
        item.id = c.id + ":" + d.id + "-" + (i + 1);
        item.cid = c.id; item.d = d.id; item.tipo = Array.isArray(q.a) ? "me" : "ce";
        lista.push(item);
      });
    });
    c.lista = lista;
    if (!this.concursos[c.id]) this.ordem.push(c.id);
    this.concursos[c.id] = c;
  },
  /* acrescenta disciplinas, questões e cargos a um concurso já registrado */
  mais: function (id, x) {
    var c = this.concursos[id];
    c.disciplinas = c.disciplinas.concat(x.disciplinas || []);
    Object.keys(x.questoes || {}).forEach(function (d) { c.questoes[d] = (c.questoes[d] || []).concat(x.questoes[d]); });
    ["cargos", "estrutura"].forEach(function (k) { if (x[k]) c[k] = x[k]; });
    this.concurso(c);
  }
};
