(function () {
  "use strict";
  var P = window.Portal, ic = P.ui.ic, emblema = P.ui.emblema, app = document.getElementById("app");

  /* ---------- armazenamento (com reserva em memória) ---------- */
  var mem = {};
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  var perfis = LS.get("portal.perfis", []), atual = LS.get("portal.atual", null), S = null, sim = null, sims = {};
  function vazio() { return { resp: {}, fav: {}, notas: {}, flags: {}, simulados: [], cargo: {}, provas: {}, coment: {}, ativo: "" }; }
  function carregar() {
    if (!perfis.some(function (p) { return p.id === atual; })) atual = perfis.length ? perfis[0].id : null;
    S = atual ? Object.assign(vazio(), LS.get("portal.dados." + atual, {})) : vazio();
    sims = (atual && LS.get("portal.sim." + atual, null)) || {};
    if (sims.qids) { var velho = sims; sims = {}; sims[chaveSim(velho)] = velho; }
    sim = null;
  }
  function salvar() { if (atual) LS.set("portal.dados." + atual, S); }
  function chaveSim(x) { return x.c + "|" + (x.kid || ""); }
  function salvarSim() { if (atual) { if (sim) sims[chaveSim(sim)] = sim; LS.set("portal.sim." + atual, sims); } }
  function perfil() { return perfis.filter(function (p) { return p.id === atual; })[0]; }

  /* concursos importados pelo usuário (valem para todos os perfis do aparelho) */
  LS.get("portal.importados", []).forEach(function (c) { try { P.concurso(c); } catch (e) {} });

  LS.get("portal.provas", []).forEach(function (p) { P.prova(p); });

  /* ---------- cargo em foco ---------- */
  function cargoDe(cid) { var c = conc(cid); if (!c || !c.cargos) return null; var id = (S.cargo || {})[cid]; return c.cargos.filter(function (k) { return k.id === id; })[0] || c.cargos[0]; }
  function discs(c) { var k = cargoDe(c.id); return k ? c.disciplinas.filter(function (d) { return k.disc.indexOf(d.id) >= 0; }) : c.disciplinas; }
  function doCargo(c) { var ids = discs(c).map(function (d) { return d.id; }); return c.lista.filter(function (q) { return ids.indexOf(q.d) >= 0; }); }
  function parte(c, d) { var x = c.disciplinas.filter(function (i) { return i.id === d; })[0]; return x && x.p === 2 ? 2 : 1; }
  function alvos() {
    var p = perfil() || {}, l = (p.alvos && p.alvos.length ? p.alvos : [p.alvo || ""]).filter(function (a) { return conc(String(a).split("|")[0]); });
    return l.length ? l : [P.ordem[0] + "|" + ((cargoDe(P.ordem[0]) || {}).id || "")];
  }
  function ativo() { var l = alvos(); return l.indexOf(S.ativo) >= 0 ? S.ativo : l[0]; }
  function foco() { return ativo().split("|")[0]; }
  function ativar(a) { var x = a.split("|"); S.ativo = a; S.cargo = S.cargo || {}; if (x[1]) S.cargo[x[0]] = x[1]; agora = null; salvar(); }
  function curto(a) { var x = a.split("|"), c = conc(x[0]), k = (c.cargos || []).filter(function (i) { return i.id === x[1]; })[0]; return c.sigla + (k ? ": " + k.nome.replace(/^Especialista Técnico: |^Cargo \d: /, "") : ""); }
  function barraFocos() {
    return '<div class="focos" role="group" aria-label="Meus cargos">' + alvos().map(function (a) { var on = a === ativo(); return '<button type="button" data-act="foco" data-v="' + esc(a) + '" aria-pressed="' + on + '" class="' + (on ? "on" : "") + '">' + emblema(conc(a.split("|")[0]), "p") + "<span>" + esc(curto(a)) + "</span></button>"; }).join("") + '<a href="#/cargos">' + ic("mais") + 'Escolher cargos</a></div>';
  }
  function listaCargos(marc) {
    return P.ordem.map(function (id) { var c = conc(id), b = P.bancas[c.banca] || {}; return '<fieldset><legend>' + emblema(c, "p") + esc(c.sigla) + ' <span class="sub">' + esc(b.nome || "") + "</span></legend>" + (c.cargos || [{ id: "", nome: c.cargo }]).map(function (k) { var v = id + "|" + k.id; return '<label class="marcar"><input type="checkbox" name="alvos" value="' + esc(v) + '"' + (marc.indexOf(v) >= 0 ? " checked" : "") + "><span>" + esc(k.nome.replace(/^Especialista Técnico: |^Cargo \d: /, "")) + "</span></label>"; }).join("") + "</fieldset>"; }).join("");
  }
  function vCargos() {
    return voltar("/", "Início") + '<h1>Meus cargos</h1><p>Marque quantos quiser, inclusive de concursos diferentes. Cada um tem a própria folha e os próprios simulados.</p><form class="card" data-form="cargos">' + listaCargos(alvos()) + '<button class="btn p larg" type="submit">Salvar cargos</button></form>';
  }
  function andamento() {
    var ks = Object.keys(sims).filter(function (k) { return sims[k] && conc(sims[k].c); });
    if (!ks.length) return "";
    return '<div class="card"><h2>Simulados em andamento</h2><ul class="lst">' + ks.map(function (k) { var x = sims[k]; return '<li class="linha entre"><div><b>' + esc(conc(x.c).sigla + (x.k ? ", " + x.k : "")) + '</b><div class="sub">' + Object.keys(x.r).length + " de " + x.qids.length + ' respondidas</div></div><button type="button" class="btn p peq" data-act="simabre" data-k="' + esc(k) + '">Continuar</button></li>'; }).join("") + "</ul></div>";
  }
  function selCargo(c) {
    if (!c.cargos) return "";
    var k = cargoDe(c.id);
    return '<label class="campo"><span>Cargo</span><select data-cargo="' + c.id + '">' + c.cargos.map(function (x) { return '<option value="' + x.id + '"' + (x.id === k.id ? " selected" : "") + ">" + esc(x.nome) + "</option>"; }).join("") + "</select></label>";
  }
  function bolinhas(l) { return '<div class="bol" aria-hidden="true">' + l.map(function (q) { var r = S.resp[q.id]; return "<i" + (r ? ' class="' + (r.ok ? "ok" : "er") + '"' : "") + "></i>"; }).join("") + "</div>"; }
  var LEG = '<div class="leg"><span><span class="bol"><i></i></span>por fazer</span><span><span class="bol"><i class="ok"></i></span>acertou</span><span><span class="bol"><i class="er"></i></span>errou</span></div>';
  function folha(c, extra) {
    return LEG + '<div class="folha">' + discs(c).map(function (d) {
      var l = c.lista.filter(function (q) { return q.d === d.id; }), s = stats(l);
      return '<a class="disc" href="#/q?c=' + c.id + "&d=" + d.id + (extra || "") + '"><div class="linha entre"><b>' + esc(d.nome) + '</b><span class="sub">' + s.resp + " de " + s.tot + " resolvidas" + (s.resp ? ", " + pct(s.ok, s.resp) + "% certas" : "") + "</span></div>" + bolinhas(l) + "</a>";
    }).join("") + "</div>";
  }

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function conc(id) { return P.concursos[id]; }
  function todas() { var l = []; P.ordem.forEach(function (id) { l = l.concat(conc(id).lista); }); return l; }
  function achar(qid) { var c = conc(String(qid).split(":")[0]); return c && c.lista.filter(function (q) { return q.id === qid; })[0]; }
  function nomeDisc(c, d) { var x = c.disciplinas.filter(function (i) { return i.id === d; })[0]; return x ? x.nome : d; }
  function certa(q, r) { return q.tipo === "me" ? Number(r) === q.g : r === q.g; }
  function gabTxt(q) { return q.tipo === "me" ? "letra " + "ABCDE"[q.g] : (q.g === "C" ? "Certo" : "Errado"); }
  function embaralhar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function stats(lista) { var s = { tot: lista.length, resp: 0, ok: 0 }; lista.forEach(function (q) { var r = S.resp[q.id]; if (r) { s.resp++; if (r.ok) s.ok++; } }); return s; }
  function data(ts) { return new Date(ts).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function tempo(seg) { seg = Math.max(0, Math.round(seg)); var h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60; return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(s).padStart(2, "0"); }
  var tt;
  function toast(m) { var t = document.getElementById("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function baixar(nome, obj) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
  function ir(h) { if (location.hash === h) render(); else location.hash = h; }
  function rota() { var h = location.hash.replace(/^#/, "") || "/", i = h.indexOf("?"); return { path: i < 0 ? h : h.slice(0, i), q: new URLSearchParams(i < 0 ? "" : h.slice(i + 1)) }; }

  /* ---------- navegação ---------- */
  var NAV = [["/", "Início", "inicio"], ["/q", "Questões", "questoes"], ["/sim", "Simulado", "simulado"], ["/provas", "Provas", "provas"], ["/desempenho", "Evolução", "evolucao"]];
  function voltar(h, t) { return '<a class="voltar" href="#' + h + '">' + ic("voltar") + t + "</a>"; }
  function nav(path) {
    var on = function (p) { return p === "/" ? (path === "/" || path.indexOf("/c/") === 0) : path.indexOf(p) === 0; };
    document.getElementById("tabs").innerHTML = NAV.map(function (n) {
      return '<a href="#' + n[0] + '" class="' + (on(n[0]) ? "on" : "") + '"' + (on(n[0]) ? ' aria-current="page"' : "") + ">" + ic(n[2]) + n[1] + "</a>";
    }).join("");
    document.getElementById("navTopo").innerHTML = NAV.map(function (n) { return '<a href="#' + n[0] + '" class="' + (on(n[0]) ? "on" : "") + '">' + n[1] + "</a>"; }).join("");
    var p = perfil(), b = document.getElementById("perfilBtn");
    b.innerHTML = p ? '<span class="avatar">' + esc(p.nome.trim().charAt(0).toUpperCase()) + '</span><span class="n">' + esc(p.nome.split(" ")[0]) + "</span>" : "";
  }
  document.getElementById("perfilBtn").addEventListener("click", function () { ir("#/mais"); });

  /* ---------- por que a resposta é essa ---------- */
  function porque(q) {
    var w = P.porques[q.id], t = esc(q.c || "Sem explicação cadastrada.");
    if (q.tipo === "ce") return "<div><h4>" + ic(q.g === "C" ? "certo" : "errado") + "Por que o item está " + (q.g === "C" ? "certo" : "errado") + "</h4><p>" + t + "</p></div>";
    if (!w) return "<div><h4>" + ic("certo") + "Como chegar à letra " + "ABCDE"[q.g] + "</h4><p>" + t + "</p></div>";
    return "<div><h4>" + ic("certo") + "Por que é a letra " + "ABCDE"[q.g] + "</h4><p>" + t + "</p></div><div><h4>" + ic("errado") + 'Por que não são as outras</h4><ul class="pqs">' + w.map(function (x, i) { return x ? "<li><b>" + "ABCDE"[i] + "</b><span>" + esc(x) + "</span></li>" : ""; }).join("") + "</ul></div>";
  }

  /* ---------- comentários ----------
     Salvos no aparelho (visíveis aos cadastros dele) e públicos, que são issues abertas
     no repositório com o código da questão entre colchetes no título. Fechar a issue oculta o comentário. */
  var pub = null, pubErro = false;
  function doAparelho(qid) {
    var l = [];
    perfis.forEach(function (p) { var d = p.id === atual ? S : LS.get("portal.dados." + p.id, {}); (((d || {}).coment || {})[qid] || []).forEach(function (c, i) { l.push({ n: p.nome, t: c.t, ts: c.ts, i: i, meu: p.id === atual }); }); });
    return l.sort(function (a, b) { return a.ts - b.ts; });
  }
  function publicos(qid) { return (pub || []).filter(function (x) { return x.q === qid; }); }
  function comentLista(q) {
    var a = doAparelho(q.id), b = publicos(q.id), h = "";
    a.forEach(function (c) { h += '<li><div class="linha entre"><b>' + esc(c.n) + '</b><span class="sub">' + data(c.ts) + ", neste aparelho</span></div><p>" + esc(c.t) + "</p>" + (c.meu ? '<button type="button" class="btn peq fant perigo" data-act="cdel" data-i="' + c.i + '">' + ic("apagar") + 'Apagar</button>' : "") + "</li>"; });
    b.forEach(function (c) { h += '<li><div class="linha entre"><b>' + esc(c.n) + '</b><span class="sub">' + data(c.ts) + ", público</span></div><p>" + esc(c.t) + '</p><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + (c.resp ? c.resp + (c.resp === 1 ? " resposta" : " respostas") : "Responder") + " no GitHub</a></li>"; });
    return (h ? '<ul class="lst">' + h + "</ul>" : "<p>Ninguém comentou ainda. Conte como você pensou a questão.</p>") + (pubErro ? '<p class="sub">Não foi possível carregar os comentários públicos agora.</p>' : "");
  }
  function comentRot(q) { var n = doAparelho(q.id).length + publicos(q.id).length; return "Comentários" + (n ? " (" + n + ")" : ""); }
  function comentHtml(q) {
    return '<details class="cmt dobra"><summary>' + ic("comentario") + "<span>" + comentRot(q) + '</span></summary><div class="clista">' + comentLista(q) + '</div><label class="campo"><span>Seu comentário</span><textarea class="ctxt" maxlength="1500"></textarea></label>' +
      '<div class="grade g2"><button type="button" class="btn p" data-act="csalva">Comentar neste aparelho</button>' + (P.config.repo ? '<button type="button" class="btn" data-act="cpub">Publicar para todos</button>' : "") + "</div>" +
      (P.config.repo ? '<p class="sub mt">Publicar exige conta no GitHub, e o comentário aparece com o seu nome de usuário de lá.</p>' : "") + "</details>";
  }
  function comentAtualiza() {
    document.querySelectorAll(".q").forEach(function (el) { var d = el.querySelector(".cmt"), q = d && achar(el.getAttribute("data-qid")); if (!q) return; d.querySelector("summary span").textContent = comentRot(q); d.querySelector(".clista").innerHTML = comentLista(q); });
  }
  function carregaPublicos() {
    if (!P.config.repo || !window.fetch) return;
    try { var k = JSON.parse(sessionStorage.getItem("portal.pub")); if (k && Date.now() - k.ts < 300000) { pub = k.l; return; } } catch (e) {}
    var l = [];
    (function pag(n) {
      fetch("https://api.github.com/repos/" + P.config.repo + "/issues?state=open&per_page=100&page=" + n).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) {
        a.forEach(function (x) { var m = /^Comentário \[([^\]]+)\]/.exec(x.title || ""); if (m && !x.pull_request) l.push({ q: m[1], n: x.user.login, t: String(x.body || "").slice(0, 1500), ts: Date.parse(x.created_at), url: x.html_url, resp: x.comments }); });
        if (a.length === 100 && n < 5) return pag(n + 1);
        pub = l.sort(function (x, y) { return x.ts - y.ts; }); try { sessionStorage.setItem("portal.pub", JSON.stringify({ ts: Date.now(), l: pub })); } catch (e) {} comentAtualiza();
      }).catch(function () { pubErro = true; comentAtualiza(); });
    })(1);
  }

  /* ---------- cartão de questão ---------- */
  function qCard(q, o) {
    o = o || {};
    var c = conc(q.cid), b = P.bancas[c.banca] || { nome: c.banca }, st = S.resp[q.id];
    var r = o.sim || o.rev ? o.r : (st ? st.r : undefined);
    var mostra = !o.sim && (o.rev || !!st), branco = mostra && (r === undefined || r === null);
    var ok = mostra && !branco && certa(q, r);
    var ops = (q.tipo === "me" ? q.a.map(function (t, i) { return [i, t, "ABCDE"[i]]; }) : [["C", "Certo", "C"], ["E", "Errado", "E"]]).map(function (x) {
      var cls = "op", eu = r !== undefined && r !== null && String(r) === String(x[0]);
      if (o.sim && eu) cls += " sel";
      if (mostra) { if (certa(q, x[0])) cls += " certa"; else if (eu) cls += " errada"; }
      return '<button type="button" class="' + cls + '" ' + (mostra ? "disabled" : 'data-act="' + (o.sim ? "simresp" : "resp") + '" data-r="' + x[0] + '"') + ">" +
        (x[2] ? '<span class="l">' + x[2] + "</span>" : "") + "<span>" + esc(x[1]) + "</span></button>";
    }).join("");
    var h = '<article class="card q" data-qid="' + esc(q.id) + '">' +
      '<div class="cab"><div class="chips">' + (o.n ? '<span class="chip m">' + o.n + "</span>" : "") +
      '<span class="chip m">' + esc(c.sigla) + '</span><span class="chip">' + esc(nomeDisc(c, q.d)) + "</span>" + (q.t ? '<span class="chip">' + esc(q.t) + "</span>" : "") +
      '<span class="chip">' + esc(q.fonte || "Inédita, estilo " + b.nome) + "</span></div>" +
      '<button type="button" class="estrela' + (S.fav[q.id] ? " on" : "") + '" data-act="fav" aria-label="Favoritar" aria-pressed="' + !!S.fav[q.id] + '">' + ic("estrela") + "</button></div>" +
      '<p class="enun">' + esc(q.e) + "</p>" +
      '<div class="ops ' + q.tipo + '">' + ops + "</div>";
    if (o.sim) {
      h += '<div class="qact"><button type="button" class="btn peq fant" data-act="simlimpar"' + (r === undefined || r === null ? " disabled" : "") + ">Deixar em branco</button></div>";
    } else if (mostra) {
      h += '<div class="fb ' + (branco ? "br" : ok ? "ok" : "bad") + '">' + ic(branco ? "branco" : ok ? "certo" : "errado") + "<span>" + (branco ? "Você deixou em branco." : ok ? "Você acertou." : "Você errou.") + " Gabarito: " + gabTxt(q) + ".</span></div>" +
        '<div class="coment">' + (q.ref ? "<div><h4>" + ic("lei") + "Legislação</h4><p>" + esc(q.ref) + "</p></div>" : "") + porque(q) +
        (q.m ? '<div class="mac"><h4>' + ic("ideia") + 'Macete</h4><p>' + esc(q.m) + "</p></div>" : "") + "</div>" + comentHtml(q) +
        '<details class="nota dobra"' + (S.notas[q.id] ? " open" : "") + "><summary>" + ic("lapis") + "<span>Minha anotação</span></summary><textarea aria-label=\"Minha anotação\" data-nota placeholder=\"Escreva o que você quer lembrar sobre esta questão\">" + esc(S.notas[q.id] || "") + "</textarea></details>" +
        '<div class="qact">' + (o.rev ? "" : '<button type="button" class="btn peq fant" data-act="refazer">' + ic("refazer") + 'Refazer</button>') +
        '<button type="button" class="btn peq fant perigo" data-act="reportar">' + ic("alerta") + (S.flags[q.id] ? "Editar erro reportado" : "Reportar erro") + "</button></div>";
    }
    return h + "</article>";
  }

  /* ---------- telas ---------- */
  function vCadastro(novo) {
    return (novo ? voltar("/mais", "Cadastro e ajustes") + "<h1>Novo cadastro</h1>" : '<div class="capa">' + P.ui.simbolo("gigante") + "<h1>Treine para a prova do seu cargo</h1><p>Questões comentadas, simulados com a regra da banca e provas anteriores do Banco do Nordeste.</p></div><h2>Crie seu cadastro</h2>") +
      '<form class="card" data-form="cadastro"><label class="campo"><span>Seu nome</span><input type="text" name="nome" required maxlength="40" autocomplete="name"></label>' +
      '<label class="campo"><span>E-mail (opcional)</span><input type="email" name="email" maxlength="80" autocomplete="email"></label>' +
      '<h3>Para quais cargos você vai estudar?</h3><p class="sub">Marque um ou mais, de qualquer concurso.</p>' + listaCargos([]) +
      '<button class="btn p larg" type="submit">Criar cadastro</button>' + (novo ? '<a class="btn fant larg" href="#/mais">Cancelar</a>' : "") +
      '<p class="sub mt">Os dados ficam neste aparelho, sem senha. Para levar o progresso a outro aparelho, use o backup.</p></form>';
  }

  var agora = null;
  function vHome() {
    var cid = foco(); S.cargo = S.cargo || {}; if (ativo().split("|")[1]) S.cargo[cid] = ativo().split("|")[1];
    var c = conc(cid), l = doCargo(c), h = "";
    h += barraFocos() + andamento();
    var q = agora && achar(agora);
    if (!q || l.indexOf(q) < 0) { var novas = l.filter(function (x) { return !S.resp[x.id]; }), er = l.filter(function (x) { return S.resp[x.id] && !S.resp[x.id].ok; }); q = embaralhar(novas.length ? novas : er.length ? er : l)[0]; agora = q && q.id; }
    h += "<h1>" + esc(perfil().nome.split(" ")[0]) + ', responda esta agora</h1>' + (q ? qCard(q) : "") +
      '<div class="grade g2"><button type="button" class="btn p" data-act="proxima">' + ic("trocar") + 'Outra questão</button><a class="btn" href="#/sim?c=' + cid + '">Fazer simulado</a></div>';
    h += '<h2 class="secao">Sua folha: ' + esc(curto(ativo())) + "</h2>" + folha(c);
    var er2 = l.filter(function (x) { return S.resp[x.id] && !S.resp[x.id].ok; }).length;
    if (er2) h += '<a class="btn larg" href="#/q?c=' + cid + '&s=erradas">Rever ' + er2 + (er2 === 1 ? " questão que errei" : " questões que errei") + "</a>";
    h += '<h2 class="secao">Concursos</h2><div class="card"><ul class="lst">' + P.ordem.map(function (id) {
      var x = conc(id), st = stats(x.lista), b = P.bancas[x.banca] || { nome: x.banca };
      return '<li><a class="item" href="#/c/' + id + '">' + emblema(x) + "<span><b>" + esc(x.nome) + '</b><span class="sub">' + esc(b.nome) + ". " + st.tot + " questões" + (x.cargos ? ", " + x.cargos.length + " cargos" : "") + "<br>" + esc(x.situacao || "") + "</span></span>" + ic("avancar") + "</a></li>";
    }).join("") + '</ul></div><a class="btn larg" href="#/mais">' + ic("mais") + "Adicionar concurso, banca ou prova</a>";
    return h;
  }

  function vConcurso(id) {
    var c = conc(id); if (!c) return '<div class="vazio">Concurso não encontrado.</div>';
    var b = P.bancas[c.banca] || { nome: c.banca, estilo: "" }, k = cargoDe(id), ps = P.provas.filter(function (p) { return p.c === id; });
    return voltar("/", "Início") + '<div class="item mb">' + emblema(c) + "<span><h1>" + esc(c.nome) + '</h1></span></div><p class="sub">' + esc(b.nome) + ". " + esc(c.situacao || "") + "</p>" +
      '<div class="card"><p>' + esc(c.resumo || "") + '</p><p>' + esc(b.estilo || "") + "</p></div>" + selCargo(c) + (k && k.vagas ? '<p class="sub">' + esc(k.vagas) + "</p>" : "") +
      '<div class="grade g2 mb"><a class="btn p" href="#/q?c=' + id + '&s=novas">Resolver questões</a><a class="btn" href="#/sim?c=' + id + '">Fazer simulado</a></div>' + folha(c) +
      '<h2 class="secao">Provas e edital</h2><div class="card">' + (ps.length ? '<p><a href="#/provas">' + ps.length + " cadernos já cadastrados com gabarito oficial</a></p>" : c.avisoProvas ? "<p>" + esc(c.avisoProvas) + "</p>" : "") + '<ul class="lst">' +
      (c.provas || []).filter(function (p) { return !ps.length || !p.ano || p.ano < 2014; }).concat(c.links || []).map(function (p) { return '<li><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.titulo + (p.ano ? ", " + p.ano : "")) + "</a>" + (p.banca ? ' <span class="chip">' + esc(p.banca) + "</span>" : "") + "</li>"; }).join("") + "</ul></div>";
  }

  var F = { c: "", d: "", s: "", b: "", lim: 8 };
  var STATUS = [["", "Todas"], ["novas", "Não resolvidas"], ["erradas", "Que errei"], ["certas", "Que acertei"], ["fav", "Favoritas"], ["notas", "Com anotação"]];
  function filtrar() {
    var l = F.c && conc(F.c) ? doCargo(conc(F.c)) : todas(), b = F.b.trim().toLowerCase();
    return l.filter(function (q) {
      var r = S.resp[q.id];
      if (F.d && q.d !== F.d) return false;
      if (F.s === "novas" && r) return false;
      if (F.s === "erradas" && !(r && !r.ok)) return false;
      if (F.s === "certas" && !(r && r.ok)) return false;
      if (F.s === "fav" && !S.fav[q.id]) return false;
      if (F.s === "notas" && !S.notas[q.id]) return false;
      if (b && (q.e + " " + (q.t || "") + " " + (q.ref || "") + " " + (q.a || []).join(" ")).toLowerCase().indexOf(b) < 0) return false;
      return true;
    });
  }
  function listaHtml() {
    var l = filtrar(), h = '<p class="sub mb">' + l.length + (l.length === 1 ? " questão" : " questões") + "</p>";
    if (!l.length) return h + '<div class="card vazio"><p>Nenhuma questão com esses filtros.</p><a class="btn" href="#/q">Limpar filtros</a></div>';
    h += l.slice(0, F.lim).map(function (q) { return qCard(q); }).join("");
    if (l.length > F.lim) h += '<button type="button" class="btn larg" data-act="maisq">Mostrar mais ' + Math.min(8, l.length - F.lim) + "</button>";
    return h;
  }
  function vBanco(q) {
    F.c = q.get("c") || ""; F.d = q.get("d") || ""; F.s = q.get("s") || ""; F.b = ""; F.lim = 8;
    if (!conc(F.c)) F.c = "";
    if (F.c && F.d && !discs(conc(F.c)).some(function (d) { return d.id === F.d; })) F.d = "";
    var c = conc(F.c);
    return "<h1>Banco de questões</h1>" +
      '<div class="card filtros"><label class="campo"><span>Concurso</span><select data-f="c"><option value="">Todos</option>' + P.ordem.map(function (id) { return '<option value="' + id + '"' + (F.c === id ? " selected" : "") + ">" + esc(conc(id).sigla) + "</option>"; }).join("") + "</select></label>" +
      '<label class="campo"><span>Disciplina</span><select data-f="d"' + (c ? "" : " disabled") + '><option value="">Todas</option>' + (c ? discs(c).map(function (d) { return '<option value="' + d.id + '"' + (F.d === d.id ? " selected" : "") + ">" + esc(d.nome) + "</option>"; }).join("") : "") + "</select></label>" +
      '<label class="campo"><span>Mostrar</span><select data-f="s">' + STATUS.map(function (s) { return '<option value="' + s[0] + '"' + (F.s === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></label>" +
      (c && c.cargos ? '<div class="tot">' + selCargo(c) + "</div>" : "") +
      '<label class="campo tot"><span>Buscar por palavra, tópico ou lei</span><input type="search" data-f="b" placeholder="Ex.: crase, LGPD, 9.784"></label></div>' +
      '<div id="lista">' + listaHtml() + "</div>";
  }

  function vSimConfig(q) {
    var cid = q.get("c") && conc(q.get("c")) ? q.get("c") : foco(), c = conc(cid), b = P.bancas[c.banca] || {}, e = c.estrutura, l = doCargo(c);
    function n(p) { return l.filter(function (x) { return parte(c, x.d) === p; }).length; }
    var n1 = Math.min(e ? e.basicos : 20, n(1)), n2 = Math.min(e ? e.especificos : 0, n(2));
    return "<h1>Simulado</h1>" + barraFocos() + andamento() +
      '<form class="card" data-form="sim"><label class="campo"><span>Concurso</span><select name="c" data-act-change="simc">' + P.ordem.map(function (id) { return '<option value="' + id + '"' + (id === cid ? " selected" : "") + ">" + esc(conc(id).sigla) + "</option>"; }).join("") + "</select></label>" + selCargo(c) +
      '<div class="grade g2"><label class="campo"><span>Questões básicas (até ' + n(1) + ')</span><input type="number" name="n1" min="0" max="' + n(1) + '" value="' + n1 + '"></label>' +
      '<label class="campo"><span>Questões específicas (até ' + n(2) + ')</span><input type="number" name="n2" min="0" max="' + n(2) + '" value="' + n2 + '"></label></div>' +
      '<label class="campo"><span>Tempo em minutos (0 para sem limite)</span><input type="number" name="t" min="0" max="600" value="' + (e ? Math.max(20, Math.round(e.minutos * (n1 + n2) / (e.basicos + e.especificos))) : 60) + '"></label>' +
      '<details><summary>Escolher disciplinas</summary>' + discs(c).map(function (d) { return '<label class="marcar"><input type="checkbox" name="d" value="' + d.id + '" checked><span>' + esc(d.nome) + "</span></label>"; }).join("") + "</details>" +
      '<label class="marcar"><input type="checkbox" name="novas" checked><span>Dar preferência às que ainda não resolvi</span></label>' +
      '<div class="aviso">' + esc(b.estilo || "") + (e && e.nota ? " " + esc(e.nota) : "") + "</div>" +
      (sims[cid + "|" + ((cargoDe(cid) || {}).id || "")] ? '<p>Já existe um simulado em andamento deste cargo. Começar outro descarta o anterior.</p>' : "") +
      '<button class="btn p larg" type="submit">Começar simulado</button></form>';
  }

  var relogio;
  function vProva() {
    if (!sim) { var ks = Object.keys(sims); if (ks.length) sim = sims[sims[ativo()] ? ativo() : ks[0]]; }
    if (!sim) return '<div class="card vazio">Nenhum simulado em andamento.<br><br><a class="btn p" href="#/sim">Montar simulado</a></div>';
    var q = achar(sim.qids[sim.i]), feitas = sim.qids.filter(function (id) { return sim.r[id] !== undefined; }).length;
    var h = '<div class="simtopo"><div class="linha entre"><div><b>Questão ' + (sim.i + 1) + " de " + sim.qids.length + '</b><div class="sub">' + feitas + (feitas === 1 ? " respondida" : " respondidas") + '</div></div><div class="relogio" id="relogio">' + (sim.fim ? "" : "Sem limite") + '</div></div><div class="barra"><i style="width:' + pct(sim.i + 1, sim.qids.length) + '%"></i></div></div>';
    h += q ? qCard(q, { sim: true, r: sim.r[q.id] }) : '<div class="card">Questão indisponível.</div>';
    h += '<div class="grade par"><button type="button" class="btn" data-act="simnav" data-i="' + (sim.i - 1) + '"' + (sim.i === 0 ? " disabled" : "") + '>Anterior</button><button type="button" class="btn p" data-act="simnav" data-i="' + (sim.i + 1) + '"' + (sim.i === sim.qids.length - 1 ? " disabled" : "") + ">Próxima</button></div>";
    h += '<div class="card mt"><p class="sub">Mapa da prova</p><div class="mapa">' + sim.qids.map(function (id, i) { return '<button type="button" data-act="simnav" data-i="' + i + '" class="' + (sim.r[id] !== undefined ? "r" : "") + (i === sim.i ? " at" : "") + '">' + (i + 1) + "</button>"; }).join("") + "</div>" +
      '<div id="fimBox" class="mt"><button type="button" class="btn larg" data-act="simfim1">Finalizar simulado</button></div></div>';
    return h;
  }
  function tique() {
    var el = document.getElementById("relogio"); if (!el || !sim || !sim.fim) return;
    var resta = (sim.fim - Date.now()) / 1000;
    el.textContent = tempo(resta); el.classList.toggle("fim", resta < 300);
    if (resta <= 0) { toast("Tempo esgotado"); finalizar(); }
  }
  function finalizar() {
    var c = conc(sim.c), b = P.bancas[c.banca] || {}, pen = b.penalidade || 0;
    var res = { id: "s" + Date.now(), ts: Date.now(), c: sim.c, k: sim.k, kid: sim.kid, n: sim.qids.length, certos: 0, errados: 0, branco: 0, pen: pen, dur: Math.round((Date.now() - sim.ini) / 1000), itens: [], disc: {} };
    sim.qids.forEach(function (id) {
      var q = achar(id); if (!q) return;
      var r = sim.r[id], d = res.disc[q.d] = res.disc[q.d] || { c: 0, e: 0, b: 0 };
      res.itens.push({ q: id, r: r === undefined ? null : r });
      if (r === undefined) { res.branco++; d.b++; return; }
      var ok = certa(q, r); if (ok) { res.certos++; d.c++; } else { res.errados++; d.e++; }
      var ant = S.resp[id]; S.resp[id] = { r: r, ok: ok, ts: Date.now(), n: (ant ? ant.n : 0) + 1 };
    });
    res.nota = res.certos - pen * res.errados;
    S.simulados.unshift(res); S.simulados = S.simulados.slice(0, 40);
    delete sims[chaveSim(sim)]; sim = null; salvar(); salvarSim(); clearInterval(relogio);
    ir("#/sim/r/" + res.id);
  }
  function cortes(c, r) {
    var e = c.estrutura, x = { 1: 0, 2: 0 }, n = { 1: 0, 2: 0 };
    Object.keys(r.disc).forEach(function (d) { var v = r.disc[d], p = parte(c, d); x[p] += v.c - r.pen * v.e; n[p] += v.c + v.e + v.b; });
    if (!e || !e.cortes || n[1] !== e.basicos || n[2] !== e.especificos) return "";
    function li(t, v, m) { return '<li class="linha entre"><span>' + t + '</span><b class="' + (v >= m ? "c-ok" : "c-er") + '">' + v + " (mínimo " + m + ")</b></li>"; }
    var ok = x[1] >= e.cortes.b && x[2] >= e.cortes.e && r.nota >= e.cortes.t;
    return '<h2 class="secao">Nota mínima do edital</h2><div class="card"><p><b class="' + (ok ? "c-ok" : "c-er") + '">' + (ok ? "Você atingiu os mínimos." : "Você ficaria eliminado por nota mínima.") + '</b></p><ul class="lst">' + li("Básicos", x[1], e.cortes.b) + li("Específicos", x[2], e.cortes.e) + li("Total", r.nota, e.cortes.t) + "</ul></div>";
  }
  function vResultado(id) {
    var r = S.simulados.filter(function (x) { return x.id === id; })[0]; if (!r) return '<div class="card vazio">Resultado não encontrado.</div>';
    var c = conc(r.c); if (!c) return '<div class="card vazio">O concurso deste simulado não está mais disponível.</div>';
    var b = P.bancas[c.banca] || {};
    var h = voltar("/desempenho", "Evolução") + '<h1>Resultado do simulado</h1><p class="sub">' + esc(c.sigla + (r.k ? ", " + r.k : "")) + ". " + data(r.ts) + ", em " + tempo(r.dur) + "</p>" +
      '<div class="card"><div class="linha entre"><div><div class="nota-g">' + (r.pen ? r.nota : pct(r.certos, r.n) + "%") + '</div><div class="sub">' + (r.pen ? "pontos líquidos de " + r.n + " possíveis" : r.certos + " de " + r.n + " questões") + "</div></div>" +
      (r.pen ? '<span class="chip m">' + pct(Math.max(0, r.nota), r.n) + "% da prova</span>" : "") + "</div>" +
      '<div class="tri"><div><b class="c-ok">' + r.certos + '</b><span>certas</span></div><div><b class="c-er">' + r.errados + "</b><span>erradas</span></div><div><b>" + r.branco + "</b><span>em branco</span></div></div>" +
      (r.pen ? '<p class="sub mt">Na ' + esc(b.nome) + ", cada erro anula um acerto: " + r.certos + " − " + r.errados + " = " + r.nota + ".</p>" : "") + "</div>" +
      cortes(c, r) + '<h2 class="secao">Por disciplina</h2><div class="card">' + c.disciplinas.filter(function (d) { return r.disc[d.id]; }).map(function (d) {
        var x = r.disc[d.id], t = x.c + x.e + x.b;
        return '<div class="disc"><div class="linha entre"><b>' + esc(d.nome) + '</b><span class="sub">' + x.c + " certas, " + x.e + " erradas, " + x.b + ' em branco</span></div><div class="barra ok"><i style="width:' + pct(x.c, t) + '%"></i></div></div>';
      }).join("") + "</div>" +
      '<h2 class="secao">Correção comentada</h2>' + r.itens.map(function (it, i) { var q = achar(it.q); return q ? qCard(q, { rev: true, r: it.r, n: i + 1 }) : ""; }).join("") +
      '<a class="btn p larg" href="#/sim?c=' + r.c + '">Fazer outro simulado</a>';
    return h;
  }

  function vDesempenho() {
    var s = stats(todas()), h = "<h1>Sua evolução</h1>";
    h += '<div class="card"><div class="nota-g">' + (s.resp ? pct(s.ok, s.resp) + "%" : "0%") + '</div><div class="sub">' + (s.resp ? "de acerto nas questões resolvidas" : "Resolva questões para acompanhar seu acerto.") + '</div><div class="tri"><div><b>' + s.resp + '</b><span>resolvidas</span></div><div><b class="c-ok">' + s.ok + '</b><span>certas</span></div><div><b class="c-er">' + (s.resp - s.ok) + "</b><span>erradas</span></div></div></div>";
    h += '<h2 class="secao">Meus cargos</h2><div class="card"><ul class="lst">' + alvos().map(function (a) {
      var x = a.split("|"), c = conc(x[0]), k = (c.cargos || []).filter(function (i) { return i.id === x[1]; })[0], st = stats(k ? c.lista.filter(function (q) { return k.disc.indexOf(q.d) >= 0; }) : c.lista);
      var ss = S.simulados.filter(function (r) { return r.c === x[0] && (r.kid === x[1] || (k && r.k === k.nome)); });
      return "<li><b>" + esc(curto(a)) + '</b><div class="barra"><i style="width:' + pct(st.resp, st.tot) + '%"></i></div><div class="sub">' + st.resp + " de " + st.tot + " resolvidas" + (st.resp ? ", " + pct(st.ok, st.resp) + "% certas" : "") + ". " + (ss.length ? ss.length + (ss.length === 1 ? " simulado" : " simulados") + ", último com " + (ss[0].pen ? ss[0].nota + " pontos de " : ss[0].certos + " certas de ") + ss[0].n : "Nenhum simulado") + ".</div></li>";
    }).join("") + "</ul></div>" + '<h2 class="secao">Detalhe por disciplina</h2>' + barraFocos() + folha(conc(foco()));
    h += '<h2 class="secao">Simulados</h2><div class="card">' + (S.simulados.length ? '<ul class="lst">' + S.simulados.map(function (r) {
      var c = conc(r.c);
      return '<li><a href="#/sim/r/' + r.id + '"><b>' + esc((c ? c.sigla : r.c) + (r.k ? ", " + r.k : "")) + "</b>, " + data(r.ts) + '</a><div class="sub">' + (r.pen ? r.nota + " pontos líquidos de " + r.n : pct(r.certos, r.n) + "%, " + r.certos + " de " + r.n) + ". Tempo: " + tempo(r.dur) + "</div></li>";
    }).join("") + "</ul>" : '<p>Nenhum simulado ainda. <a href="#/sim">Fazer o primeiro</a></p>') + "</div>";
    var pf = P.provas.filter(function (p) { return S.provas[p.id] && S.provas[p.id].fim; });
    if (pf.length) h += '<h2 class="secao">Provas anteriores</h2><div class="card"><ul class="lst">' + pf.map(function (p) { var z = notaProva(p); return '<li><a href="#/provas/' + p.id + '">' + esc(p.titulo + ", " + p.ano) + '</a><div class="sub">' + z.txt + "</div></li>"; }).join("") + "</ul></div>";
    var fl = Object.keys(S.flags);
    if (fl.length) h += '<h2 class="secao">Erros que você reportou</h2><div class="card"><ul class="lst">' + fl.map(function (id) { return "<li><b>" + esc(id) + '</b><div class="sub">' + esc(S.flags[id]) + "</div></li>"; }).join("") + '</ul><button type="button" class="btn peq" data-act="copiarflags" class="mt">Copiar lista</button></div>';
    return h;
  }

  /* ---------- provas anteriores: folha de respostas ---------- */
  function prova(id) { return P.provas.filter(function (p) { return p.id === id; })[0]; }
  function secDe(p, n) { return p.secoes.filter(function (s) { return n >= s[0] && n <= s[1]; })[0] || [0, 0, "Prova", 1]; }
  function temaDe(p, n) { var t = (p.temas || []).filter(function (s) { return n >= s[0] && n <= s[1]; })[0]; return t ? t[2] : ""; }
  function notaProva(p) {
    var r = (S.provas[p.id] || {}).r || {}, z = { c: 0, e: 0, b: 0, x: 0, pts: 0, max: 0, sec: {} };
    p.gab.split("").forEach(function (g, i) {
      var n = p.ini + i, s = secDe(p, n), w = s[3] || 1, v = z.sec[s[2]] = z.sec[s[2]] || { c: 0, n: 0 };
      if (g === "X") { z.x++; return; }
      z.max += w; v.n++;
      if (!r[n]) z.b++; else if (r[n] === g) { z.c++; v.c++; z.pts += w; } else { z.e++; z.pts -= p.penalidade || 0; }
    });
    z.txt = z.pts + (p.penalidade ? " pontos líquidos de " : " pontos de ") + z.max; return z;
  }
  function vProvas() {
    var k = cargoDe("bnb-2027"), h = "<h1>Provas anteriores</h1><p>Abra o caderno oficial, marque suas respostas aqui e corrija com o gabarito definitivo da banca.</p>";
    var anos = {}; P.provas.forEach(function (p) { (anos[p.ano] = anos[p.ano] || []).push(p); });
    h += '<div class="card"><ul class="lst">' + Object.keys(anos).sort(function (a, b) { return b - a; }).map(function (a) { return anos[a].map(function (p) {
      var s = S.provas[p.id], m = s ? Object.keys(s.r || {}).length : 0, c = conc(p.c);
      return '<li><a class="item" href="#/provas/' + p.id + '"><span class="ano' + (s && s.fim ? " feito" : "") + '">' + p.ano + "</span><span><b>" + esc(p.titulo) + '</b><span class="sub">' + esc((c ? c.sigla + ", " : "") + p.banca) + ". " + p.gab.length + " questões" + (s && s.fim ? "<br>" + notaProva(p).txt : m ? "<br>" + m + " marcadas" : "") + "</span></span>" + ic("avancar") + "</a></li>"; }).join(""); }).join("") + "</ul></div>";
    var c = conc("bnb-2027"), v = c ? c.provas.filter(function (p) { return !p.ano || p.ano < 2014; }) : [];
    if (v.length) h += '<h2 class="secao">Outras provas do BNB</h2><p>Estas ainda não têm gabarito no portal. Baixe no acervo e cadastre abaixo.</p><div class="card"><ul class="lst">' + v.map(function (p) { return '<li><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.titulo + (p.ano ? ", " + p.ano : "")) + '</a> <span class="chip">' + esc(p.banca) + "</span></li>"; }).join("") + "</ul></div>";
    h += '<h2 class="secao">Cadastrar uma prova</h2><form class="card" data-form="prova"><label class="campo"><span>Nome da prova</span><input type="text" name="titulo" required maxlength="80"></label><div class="grade g2"><label class="campo"><span>Banca</span><input type="text" name="banca" required maxlength="40"></label><label class="campo"><span>Ano</span><input type="number" name="ano" min="1980" max="2100" required></label></div>' +
      '<label class="campo"><span>Concurso</span><select name="c">' + P.ordem.map(function (id) { return '<option value="' + id + '">' + esc(conc(id).sigla) + "</option>"; }).join("") + '<option value="">Outro</option></select></label><label class="campo"><span>Tipo de questão</span><select name="tipo"><option value="me">Múltipla escolha (A a E)</option><option value="ce">Certo ou errado (erro anula acerto)</option></select></label>' +
      '<label class="campo"><span>Gabarito</span><textarea name="gab" required placeholder="Cole as letras em ordem: A D B C X. Use X para anulada."></textarea></label><label class="campo"><span>Link do caderno (opcional)</span><input type="url" name="pdf"></label><button class="btn p larg" type="submit">Cadastrar prova</button></form>';
    return h;
  }
  function pq(p, n) {
    var s = S.provas[p.id] || { r: {} }, g = p.gab.charAt(n - p.ini), r = (s.r || {})[n], fim = s.fim, t = temaDe(p, n);
    var st = !fim ? "" : g === "X" ? "Anulada" : !r ? "Em branco. Gabarito " + g : r === g ? "Certa" : "Errada. Gabarito " + g;
    return '<div class="pq" data-n="' + n + '"><div class="t"><b>' + n + "</b>" + esc(t) + (st ? ' <strong class="' + (g !== "X" && r === g ? "c-ok" : r && g !== "X" ? "c-er" : "") + '">' + st + "</strong>" : "") + '</div><div class="o">' + (p.tipo === "me" ? "ABCDE" : "CE").split("").map(function (l) {
      var c = "oval"; if (fim) { if (l === g) c += " certa"; else if (l === r && g !== "X") c += " errada"; else if (l === r) c += " sel"; } else if (l === r) c += " sel";
      return '<button type="button" class="' + c + '" data-act="marca" data-l="' + l + '" aria-label="Questão ' + n + ", " + l + '" aria-pressed="' + (l === r) + '"' + (fim ? " disabled" : "") + "><span>" + l + "</span></button>"; }).join("") + "</div></div>";
  }
  function vCaderno(id) {
    var p = prova(id); if (!p) return '<div class="card vazio">Prova não encontrada.</div>';
    var s = S.provas[id] || { r: {} }, h = voltar("/provas", "Provas") + "<h1>" + esc(p.titulo) + '</h1><p class="sub">' + esc(p.banca + ", " + p.ano) + ". " + p.gab.length + " questões." + (p.obs ? " " + esc(p.obs) : "") + (p.penalidade ? " Cada erro anula um acerto." : "") + "</p>";
    h += '<div class="grade g2 mb">' + (p.pdf ? '<a class="btn p" href="' + esc(p.pdf) + '" target="_blank" rel="noopener">' + ic("abrir") + 'Abrir caderno (PDF)</a>' : "") + (p.gabUrl ? '<a class="btn" href="' + esc(p.gabUrl) + '" target="_blank" rel="noopener">' + ic("abrir") + 'Gabarito oficial (PDF)</a>' : "") + "</div>";
    if (s.fim) {
      var z = notaProva(p);
      h += '<div class="card"><div class="nota-g">' + z.pts + '</div><div class="sub">' + (p.penalidade ? "pontos líquidos" : "pontos") + " de " + z.max + (z.x ? ". Questões anuladas ficam fora da conta." : "") + '</div><div class="tri"><div><b class="c-ok">' + z.c + '</b><span>certas</span></div><div><b class="c-er">' + z.e + "</b><span>erradas</span></div><div><b>" + z.b + '</b><span>em branco</span></div></div><ul class="lst mt">' +
        Object.keys(z.sec).map(function (k) { return '<li class="linha entre"><span>' + esc(k) + "</span><b>" + z.sec[k].c + " de " + z.sec[k].n + "</b></li>"; }).join("") + '</ul><button type="button" class="btn larg" data-act="provarefaz" data-id="' + id + '" class="mt">Refazer a prova</button></div>';
    }
    p.secoes.forEach(function (sc) { h += '<h2 class="secao">' + esc(sc[2]) + '</h2><div class="folha">'; for (var n = sc[0]; n <= sc[1]; n++) h += pq(p, n); h += "</div>"; });
    if (!s.fim) h += '<div class="barrafixa linha entre"><span id="nmarc">' + Object.keys(s.r || {}).length + " de " + p.gab.length + ' marcadas</span><button type="button" class="btn p peq" data-act="corrige" data-id="' + id + '">Corrigir prova</button></div>';
    if (p.minha) h += '<button type="button" class="btn fant perigo larg" data-act="rmprova" data-id="' + id + '">Remover esta prova</button>';
    return h;
  }

  function vMais() {
    var imp = LS.get("portal.importados", []).map(function (c) { return c.id; });
    var h = voltar("/", "Início") + "<h1>Cadastro e ajustes</h1>";
    h += '<a class="btn larg" href="#/cargos">Meus concursos e cargos</a><h2 class="secao">Cadastros neste aparelho</h2><div class="card"><ul class="lst">' + perfis.map(function (p) {
      var d = p.id === atual ? S : Object.assign(vazio(), LS.get("portal.dados." + p.id, {})), n = Object.keys(d.resp).length;
      return '<li><div class="linha entre"><div class="linha"><span class="avatar">' + esc(p.nome.trim().charAt(0).toUpperCase()) + "</span><div><b>" + esc(p.nome) + "</b>" + (p.id === atual ? ' <span class="chip m">em uso</span>' : "") + '<div class="sub">' + n + (n === 1 ? " questão resolvida" : " questões resolvidas") + (p.email ? ", " + esc(p.email) : "") + "</div></div></div>" +
        '<div class="linha">' + (p.id === atual ? "" : '<button type="button" class="btn peq" data-act="usar" data-id="' + p.id + '">Usar</button>') + '<button type="button" class="btn peq fant perigo" data-act="excluir" data-id="' + p.id + '">Excluir</button></div></div></li>';
    }).join("") + '</ul><div class="grade g2 mt"><a class="btn" href="#/cadastro">' + ic("mais") + 'Novo cadastro</a><button type="button" class="btn" data-act="backup">' + ic("baixar") + 'Baixar meu backup</button></div>' +
      '<label class="btn larg mt">' + ic("enviar") + 'Restaurar backup<input type="file" accept=".json,application/json" data-arq="backup" hidden></label>' +
      '<p class="sub mt">Cada cadastro guarda as próprias respostas, anotações, favoritas e simulados. Os dados ficam neste navegador: use o backup para trocar de aparelho.</p></div>';
    h += '<h2 class="secao">Adicionar concurso ou questões</h2><div class="card"><p>Para corrigir uma prova antiga, use <a href="#/provas">Provas</a>.</p><p>Importe um arquivo <code>.json</code> com um concurso novo (ou uma versão maior de um já existente). Serve também para carregar provas anteriores que você digitou.</p>' +
      '<div class="grade g2"><label class="btn p">' + ic("enviar") + 'Importar arquivo<input type="file" accept=".json,application/json" data-arq="concurso" hidden></label><button type="button" class="btn" data-act="modelo">' + ic("baixar") + 'Baixar modelo</button></div>' +
      (imp.length ? '<ul class="lst mt">' + imp.map(function (id) { return '<li class="linha entre"><span><b>' + esc(conc(id) ? conc(id).sigla : id) + '</b> <span class="sub">importado</span></span><button type="button" class="btn peq fant perigo" data-act="rmimp" data-id="' + esc(id) + '">Remover</button></li>'; }).join("") + "</ul>" : "") +
      '<p class="sub mt">Para deixar um concurso fixo no portal, para todo mundo, crie um arquivo na pasta <code>data</code> do repositório (copie <code>anpd.js</code> ou <code>bnb.js</code>) e inclua uma linha no <code>index.html</code>. O passo a passo está no README.</p></div>';
    h += '<h2 class="secao">Bancas cadastradas</h2><div class="card"><ul class="lst">' + Object.keys(P.bancas).map(function (k) { var b = P.bancas[k]; return "<li><b>" + esc(b.nome) + '</b> <span class="chip">' + (b.formato === "ce" ? "Certo ou errado" : "Múltipla escolha") + '</span><div class="sub">' + esc(b.estilo || "") + "</div></li>"; }).join("") + "</ul></div>";
    h += '<h2 class="secao">Aparência</h2><div class="card"><button type="button" class="btn larg" data-act="tema">' + ic("lua") + 'Trocar entre claro e escuro</button></div>';
    h += '<div class="aviso"><b>Sobre as questões.</b> São inéditas, escritas com IA no estilo de cada banca, a partir dos editais e da legislação, e ainda sem revisão de professor. As provas oficiais abrem nos PDFs originais. Leis mudam; se algo parecer errado, use “Reportar” na questão e confira o texto oficial.</div>';
    return h;
  }

  /* ---------- render ---------- */
  function render() {
    clearInterval(relogio);
    var r = rota(), p = r.path, h;
    document.body.classList.toggle("sem-nav", !atual);
    if (!atual) { nav(p); app.innerHTML = vCadastro(false); return; }
    if (p === "/") h = vHome();
    else if (p.indexOf("/c/") === 0) h = vConcurso(p.slice(3));
    else if (p === "/q") h = vBanco(r.q);
    else if (p === "/sim") h = vSimConfig(r.q);
    else if (p === "/sim/prova") h = vProva();
    else if (p.indexOf("/sim/r/") === 0) h = vResultado(p.slice(7));
    else if (p === "/provas") h = vProvas();
    else if (p.indexOf("/provas/") === 0) h = vCaderno(p.slice(8));
    else if (p === "/desempenho") h = vDesempenho();
    else if (p === "/mais") h = vMais();
    else if (p === "/cargos") h = vCargos();
    else if (p === "/cadastro") h = vCadastro(true);
    else h = vHome();
    nav(p); app.innerHTML = h;
    var tt1 = app.querySelector("h1"); document.title = (p === "/" ? "Início" : tt1 ? tt1.textContent : "Início") + " | Aprova";
    if (p === "/sim/prova" && sim && sim.fim) { tique(); relogio = setInterval(tique, 1000); }
  }
  var ultima = "";
  window.addEventListener("hashchange", function () { var p = rota().path; render(); if (p !== ultima) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); } ultima = p; });

  /* ---------- ações ---------- */
  function trocaCard(el, q, o) { var t = document.createElement("div"); t.innerHTML = qCard(q, o); el.replaceWith(t.firstChild); }
  function reportar(q) {
    var m = document.createElement("div"); m.className = "modal";
    var c = conc(q.cid), repo = P.config.repo;
    m.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-label="Reportar erro"><h2>Reportar erro na questão</h2><p class="sub">' + esc(q.id) + " · " + esc(c.sigla) + " · " + esc(nomeDisc(c, q.d)) + '</p><label class="campo"><span>O que está errado?</span><textarea id="flagTxt" placeholder="Ex.: o gabarito deveria ser Certo, porque o art. 54 diz…">' + esc(S.flags[q.id] || "") + "</textarea></label>" +
      '<div class="grade g2"><button type="button" class="btn p" data-m="salvar">Salvar</button>' + (repo ? '<button type="button" class="btn" data-m="issue">Salvar e abrir no GitHub</button>' : '<button type="button" class="btn" data-m="copiar">Salvar e copiar</button>') + '</div><button type="button" class="btn fant larg" data-m="fechar">Cancelar</button>' +
      (S.flags[q.id] ? '<button type="button" class="btn fant perigo larg" data-m="apagar">Remover este reporte</button>' : "") + "</div>";
    document.body.appendChild(m); m.querySelector("textarea").focus();
    m.addEventListener("click", function (e) {
      var a = e.target.getAttribute("data-m"); if (e.target === m) a = "fechar"; if (!a) return;
      var txt = m.querySelector("#flagTxt").value.trim(), corpo = "Questão: " + q.id + "\nEnunciado: " + q.e + "\nGabarito cadastrado: " + gabTxt(q) + "\n\nProblema: " + txt;
      if (a === "apagar") { delete S.flags[q.id]; salvar(); toast("Reporte removido"); }
      else if (a !== "fechar") {
        if (!txt) { toast("Descreva o problema"); return; }
        S.flags[q.id] = txt; salvar();
        if (a === "issue") window.open("https://github.com/" + repo + "/issues/new?title=" + encodeURIComponent("Erro na questão " + q.id) + "&body=" + encodeURIComponent(corpo), "_blank", "noopener");
        if (a === "copiar" && navigator.clipboard) navigator.clipboard.writeText(corpo).catch(function () {});
        toast(a === "copiar" ? "Salvo e copiado" : "Reporte salvo");
      }
      m.remove();
      var el = document.querySelector('.q[data-qid="' + q.id + '"]');
      if (el && S.resp[q.id] && rota().path === "/q") trocaCard(el, q);
    });
  }

  app.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), card = b.closest(".q"), q = card && achar(card.getAttribute("data-qid"));
    if (act === "foco") { ativar(b.getAttribute("data-v")); if (rota().path === "/sim") ir("#/sim?c=" + foco()); else render(); return; }
    if (act === "simabre") { sim = sims[b.getAttribute("data-k")]; ir("#/sim/prova"); return; }
    if ((act === "csalva" || act === "cpub") && q) {
      var ct = card.querySelector(".ctxt"), tx0 = ct.value.trim(); if (!tx0) { toast("Escreva o comentário"); return; }
      if (act === "cpub") { window.open("https://github.com/" + P.config.repo + "/issues/new?title=" + encodeURIComponent("Comentário [" + q.id + "] " + (q.t || "")) + "&body=" + encodeURIComponent(tx0), "_blank", "noopener"); toast("Confirme a publicação no GitHub"); try { sessionStorage.removeItem("portal.pub"); } catch (e2) {} return; }
      S.coment = S.coment || {}; (S.coment[q.id] = S.coment[q.id] || []).push({ t: tx0, ts: Date.now() }); salvar(); ct.value = ""; comentAtualiza(); toast("Comentário salvo"); return;
    }
    if (act === "cdel" && q) { S.coment[q.id].splice(Number(b.getAttribute("data-i")), 1); if (!S.coment[q.id].length) delete S.coment[q.id]; salvar(); comentAtualiza(); return; }
    if (act === "resp" && q) {
      var raw = b.getAttribute("data-r"), r = q.tipo === "me" ? Number(raw) : raw, ant = S.resp[q.id];
      S.resp[q.id] = { r: r, ok: certa(q, r), ts: Date.now(), n: (ant ? ant.n : 0) + 1 }; salvar(); trocaCard(card, q);
    } else if (act === "refazer" && q) { delete S.resp[q.id]; salvar(); trocaCard(card, q); }
    else if (act === "fav" && q) {
      if (S.fav[q.id]) delete S.fav[q.id]; else S.fav[q.id] = 1; salvar();
      b.classList.toggle("on", !!S.fav[q.id]); b.setAttribute("aria-pressed", !!S.fav[q.id]);
    } else if (act === "reportar" && q) reportar(q);
    else if (act === "proxima") { agora = null; render(); window.scrollTo(0, 0); }
    else if (act === "marca") {
      var pp = prova(rota().path.slice(8)), row = b.closest(".pq"), nn = Number(row.getAttribute("data-n")), sp = S.provas[pp.id] = S.provas[pp.id] || { r: {} }, lt = b.getAttribute("data-l");
      if (sp.r[nn] === lt) delete sp.r[nn]; else sp.r[nn] = lt; salvar();
      var tmp = document.createElement("div"); tmp.innerHTML = pq(pp, nn); row.replaceWith(tmp.firstChild);
      document.getElementById("nmarc").textContent = Object.keys(sp.r).length + " de " + pp.gab.length + " marcadas";
    }
    else if (act === "corrige") {
      var pc = prova(b.getAttribute("data-id")), sc = S.provas[pc.id] || { r: {} }, falta = pc.gab.length - Object.keys(sc.r).length;
      if (falta && b.getAttribute("data-ok") !== "1") { b.setAttribute("data-ok", "1"); b.textContent = "Corrigir com " + falta + " em branco"; return; }
      sc.fim = Date.now(); S.provas[pc.id] = sc; salvar(); render(); window.scrollTo(0, 0);
    }
    else if (act === "provarefaz") { delete S.provas[b.getAttribute("data-id")]; salvar(); render(); window.scrollTo(0, 0); }
    else if (act === "rmprova") { var rp = b.getAttribute("data-id"); LS.set("portal.provas", LS.get("portal.provas", []).filter(function (x) { return x.id !== rp; })); P.provas = P.provas.filter(function (x) { return x.id !== rp; }); toast("Prova removida"); ir("#/provas"); }
    else if (act === "maisq") { F.lim += 8; document.getElementById("lista").innerHTML = listaHtml(); }
    else if (act === "simresp" && q && sim) { var v = b.getAttribute("data-r"); sim.r[q.id] = q.tipo === "me" ? Number(v) : v; salvarSim(); render(); }
    else if (act === "simlimpar" && q && sim) { delete sim.r[q.id]; salvarSim(); render(); }
    else if (act === "simnav" && sim) { var i = Number(b.getAttribute("data-i")); if (i >= 0 && i < sim.qids.length) { sim.i = i; salvarSim(); render(); window.scrollTo(0, 0); } }
    else if (act === "simfim1" && sim) {
      var br = sim.qids.length - Object.keys(sim.r).length;
      document.getElementById("fimBox").innerHTML = '<div class="aviso">' + (br ? "Você deixou " + br + (br === 1 ? " questão" : " questões") + " em branco. " : "Todas as questões foram respondidas. ") + 'Finalizar agora?</div><div class="grade g2"><button type="button" class="btn p" data-act="simfim2">Sim, finalizar</button><button type="button" class="btn" data-act="simvolta">Voltar à prova</button></div>';
    } else if (act === "simfim2" && sim) finalizar();
    else if (act === "simvolta") render();
    else if (act === "usar") { atual = b.getAttribute("data-id"); LS.set("portal.atual", atual); carregar(); toast("Agora usando " + perfil().nome); ir("#/"); }
    else if (act === "excluir") {
      if (b.getAttribute("data-ok") !== "1") { b.setAttribute("data-ok", "1"); b.textContent = "Confirmar exclusão"; return; }
      var id = b.getAttribute("data-id"); perfis = perfis.filter(function (p) { return p.id !== id; });
      LS.set("portal.perfis", perfis); LS.del("portal.dados." + id); LS.del("portal.sim." + id);
      if (id === atual) { atual = perfis.length ? perfis[0].id : null; LS.set("portal.atual", atual); }
      carregar(); toast("Cadastro excluído"); render();
    } else if (act === "backup") baixar("aprova-" + perfil().nome.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json", { tipo: "aprova-backup", perfil: perfil(), dados: S });
    else if (act === "modelo") baixar("modelo-concurso.json", MODELO);
    else if (act === "rmimp") { var rid = b.getAttribute("data-id"); LS.set("portal.importados", LS.get("portal.importados", []).filter(function (c) { return c.id !== rid; })); toast("Removido. Recarregando…"); setTimeout(function () { location.reload(); }, 600); }
    else if (act === "tema") { var t = document.documentElement.getAttribute("data-tema") === "escuro" ? "claro" : "escuro"; document.documentElement.setAttribute("data-tema", t); LS.set("portal.tema", t); }
    else if (act === "copiarflags") { var tx = Object.keys(S.flags).map(function (k) { return k + ": " + S.flags[k]; }).join("\n"); if (navigator.clipboard) navigator.clipboard.writeText(tx).then(function () { toast("Lista copiada"); }, function () { toast("Não foi possível copiar"); }); }
  });

  app.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-nota")) { var id = t.closest(".q").getAttribute("data-qid"); if (t.value.trim()) S.notas[id] = t.value; else delete S.notas[id]; salvar(); }
    else if (t.getAttribute("data-f") === "b") { F.b = t.value; F.lim = 8; document.getElementById("lista").innerHTML = listaHtml(); }
  });
  app.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-f");
    if (t.hasAttribute("data-cargo")) { S.cargo = S.cargo || {}; S.cargo[t.getAttribute("data-cargo")] = t.value; var av = t.getAttribute("data-cargo") + "|" + t.value; if (alvos().indexOf(av) >= 0) S.ativo = av; salvar(); agora = null; var y = window.scrollY; if (rota().path === "/q") { ir("#/q?c=" + F.c + (F.s ? "&s=" + F.s : "")); } else render(); window.scrollTo(0, y); return; }
    if (f && f !== "b") { F[f] = t.value; if (f === "c") F.d = ""; ir("#/q?" + ["c", "d", "s"].filter(function (k) { return F[k]; }).map(function (k) { return k + "=" + encodeURIComponent(F[k]); }).join("&")); }
    else if (t.getAttribute("data-act-change") === "simc") ir("#/sim?c=" + t.value);
    else if (t.getAttribute("data-arq")) lerArquivo(t);
  });
  app.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, tipo = f.getAttribute("data-form"), d = new FormData(f);
    if (tipo === "cadastro") {
      var nome = String(d.get("nome") || "").trim(); if (!nome) return;
      if (!d.getAll("alvos").length) { toast("Marque pelo menos um cargo"); return; }
      var p = { id: "p" + Date.now(), nome: nome, email: String(d.get("email") || "").trim(), alvos: d.getAll("alvos"), criado: Date.now() };
      perfis.push(p); atual = p.id; LS.set("portal.perfis", perfis); LS.set("portal.atual", atual); carregar(); ativar(p.alvos[0]);
      toast("Cadastro criado"); ir("#/");
    } else if (tipo === "cargos") {
      var na = d.getAll("alvos"); if (!na.length) { toast("Marque pelo menos um cargo"); return; }
      perfil().alvos = na; LS.set("portal.perfis", perfis); ativar(na.indexOf(S.ativo) >= 0 ? S.ativo : na[0]); toast("Cargos salvos"); ir("#/");
    } else if (tipo === "prova") {
      var cru = String(d.get("gab")).toUpperCase().replace(/ANULADA/g, "X").replace(/[^A-Z]/g, ""), tp = d.get("tipo");
      if (!cru || (tp === "me" ? /[^A-EX]/ : /[^CEX]/).test(cru)) { toast("O gabarito só pode ter " + (tp === "me" ? "A a E e X" : "C, E e X")); return; }
      var nv = { id: "minha" + Date.now(), minha: true, c: d.get("c"), ano: Number(d.get("ano")), banca: String(d.get("banca")).trim(), titulo: String(d.get("titulo")).trim(), tipo: tp, ini: 1, gab: cru, secoes: [[1, cru.length, "Prova completa", 1]], temas: [], pdf: /^https?:/.test(d.get("pdf") || "") ? d.get("pdf") : "", penalidade: tp === "ce" ? 1 : 0 };
      var lp = LS.get("portal.provas", []); lp.push(nv); LS.set("portal.provas", lp); P.prova(nv); toast("Prova cadastrada com " + cru.length + " questões"); ir("#/provas/" + nv.id);
    } else if (tipo === "sim") {
      var c = conc(d.get("c")), ds = d.getAll("d"), min = Math.max(0, Number(d.get("t")) || 0), ord = discs(c).map(function (x) { return x.id; });
      function tira(p, n) {
        var g = embaralhar(doCargo(c).filter(function (q) { return ds.indexOf(q.d) >= 0 && parte(c, q.d) === p; }));
        if (d.get("novas")) g.sort(function (a, b) { return (S.resp[a.id] ? 1 : 0) - (S.resp[b.id] ? 1 : 0); });
        return g.slice(0, Math.max(0, n));
      }
      var qs = tira(1, Number(d.get("n1"))).concat(tira(2, Number(d.get("n2")))).sort(function (a, b) { return ord.indexOf(a.d) - ord.indexOf(b.d); });
      if (!qs.length) { toast("Escolha disciplinas e a quantidade de questões"); return; }
      var k = cargoDe(c.id);
      sim = { c: c.id, kid: k ? k.id : "", k: k ? k.nome : "", qids: qs.map(function (q) { return q.id; }), r: {}, i: 0, ini: Date.now(), fim: min ? Date.now() + min * 60000 : 0 };
      salvarSim(); ir("#/sim/prova");
    }
  });

  var MODELO = {
    id: "orgao-2027", sigla: "SIGLA", nome: "Nome do órgão", cargo: "Nome do cargo", banca: "fgv",
    situacao: "Edital previsto", resumo: "Resumo curto do concurso.", simulado: { questoes: 20, minutos: 60 },
    links: [{ titulo: "Página do concurso", url: "https://exemplo.gov.br" }], provas: [],
    disciplinas: [{ id: "pt", nome: "Língua Portuguesa" }, { id: "dir", nome: "Direito Administrativo" }],
    questoes: {
      pt: [{ t: "Tópico", e: "Enunciado de múltipla escolha.", a: ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D", "Alternativa E"], g: 0, ref: "Lei ou fonte (opcional)", c: "Explicação do gabarito.", m: "Macete (opcional)", fonte: "Banca 2024 · Cargo (opcional)" }],
      dir: [{ t: "Tópico", e: "Item de certo ou errado.", g: "C", c: "Explicação do gabarito." }]
    }
  };
  function lerArquivo(inp) {
    var arq = inp.files && inp.files[0]; if (!arq) return;
    var fr = new FileReader();
    fr.onload = function () {
      var o; try { o = JSON.parse(fr.result); } catch (e) { toast("Arquivo inválido: não é JSON"); return; }
      if (inp.getAttribute("data-arq") === "backup") {
        if (!o || o.tipo !== "aprova-backup" || !o.perfil || !o.dados) { toast("Este arquivo não é um backup do Aprova"); return; }
        perfis = perfis.filter(function (p) { return p.id !== o.perfil.id; }); perfis.push(o.perfil);
        LS.set("portal.perfis", perfis); LS.set("portal.dados." + o.perfil.id, o.dados); atual = o.perfil.id; LS.set("portal.atual", atual);
        carregar(); toast("Backup restaurado"); ir("#/");
      } else {
        if (!o || !o.id || !o.sigla || !Array.isArray(o.disciplinas) || !o.questoes) { toast("Faltam campos: id, sigla, disciplinas e questoes"); return; }
        var ruim = 0, tot = 0;
        o.disciplinas.forEach(function (d) { (o.questoes[d.id] || []).forEach(function (q) { tot++; if (!q.e || (Array.isArray(q.a) ? !(q.g >= 0 && q.g < q.a.length) : (q.g !== "C" && q.g !== "E"))) ruim++; }); });
        if (!tot || ruim) { toast(tot ? ruim + " questões sem enunciado ou com gabarito inválido" : "Nenhuma questão no arquivo"); return; }
        if (!P.bancas[o.banca]) P.banca({ id: o.banca || "outra", nome: o.banca || "Outra banca", formato: "me", penalidade: 0, estilo: "" });
        var imp = LS.get("portal.importados", []).filter(function (c) { return c.id !== o.id; }); delete o.lista; imp.push(o); LS.set("portal.importados", imp);
        P.concurso(o); toast(o.sigla + " importado: " + tot + " questões"); ir("#/c/" + o.id);
      }
    };
    fr.readAsText(arq);
  }

  /* ---------- início ---------- */
  var tema = LS.get("portal.tema", null) || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
  document.documentElement.setAttribute("data-tema", tema);
  carregar(); ultima = rota().path; render(); carregaPublicos();
})();
