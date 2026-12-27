/* Marca, ícones e emblemas do Aprova. Tudo em grade de 24, traço 2, pontas redondas. */
Portal.ui = (function () {
  var I = {
    inicio: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    questoes: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h4"/>',
    simulado: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 3h6"/>',
    provas: '<path d="M7 3h7l4 4v14H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4M9 14l2 2 4-4"/>',
    evolucao: '<path d="M4 4v16h16"/><path d="m8 14 4-4 3 3 5-6"/>',
    voltar: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    avancar: '<path d="m9 6 6 6-6 6"/>',
    estrela: '<path d="m12 4 2.500 5.100 5.500.800-4 3.900.900 5.500L12 16.700l-4.900 2.600.900-5.500-4-3.900 5.500-.800z"/>',
    certo: '<path d="m5 13 4 4L19 7"/>',
    errado: '<path d="M6 6l12 12M18 6 6 18"/>',
    branco: '<path d="M6 12h12"/>',
    lei: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>',
    ideia: '<path d="M9 17h6M10 20h4M8 14a6 6 0 1 1 8 0c-.700.700-1 1.400-1 3H9c0-1.600-.300-2.300-1-3z"/>',
    comentario: '<path d="M4 5h16v11H10l-4 4v-4H4z"/>',
    lapis: '<path d="m4 20 1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    refazer: '<path d="M5 12a7 7 0 1 0 2-5L5 9M5 4v5h5"/>',
    alerta: '<path d="M12 4 3 19h18zM12 10v4M12 17v.010"/>',
    trocar: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    baixar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    enviar: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    abrir: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    apagar: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
    lua: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
    /* emblemas de concurso: desenhos próprios, não são os logotipos oficiais */
    escudo: '<path d="M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6z"/><ellipse cx="12" cy="10.500" rx="2.500" ry="1.900" fill="currentColor"/><path d="M12 12v3.500"/>',
    sol: '<path d="M3 17h18M6 21h12M7 17a5 5 0 0 1 10 0M12 5v3M4.500 9.500l2 1.500M19.500 9.500l-2 1.500"/>',
    livro: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .500 8 2 2-1.500 5-2 8-2V4c-3 0-6 .500-8 2zM12 6v14"/>'
  };
  function ic(n, cls) { return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || I.livro) + "</svg>"; }
  /* símbolo: a barra do A é a bolinha marcada na folha de respostas */
  function simbolo(cls) { return '<svg class="' + (cls || "simbolo") + '" viewBox="0 0 64 64" aria-hidden="true"><path class="s1" d="M11 53 28.200 13.500a4.150 4.150 0 0 1 7.600 0L53 53"/><ellipse class="s2" cx="32" cy="42.500" rx="11.500" ry="8.200"/></svg>'; }
  function emblema(c, cls) { return '<span class="emblema' + (cls ? " " + cls : "") + '" style="--cor:' + (/^#[0-9a-f]{6}$/i.test(c.cor || "") ? c.cor : "#4a5170") + '">' + ic(c.icone || "livro") + "</span>"; }
  return { ic: ic, simbolo: simbolo, emblema: emblema, nomes: Object.keys(I) };
})();
