/*
 * Página Integrantes: departamentos e, quando houver, as pessoas, a partir de
 * js/config.js (TAURUS.departamentos e TAURUS.membros). Sem pessoas na lista,
 * cada departamento aparece só com o que faz. Quem não tem foto aparece só com o nome.
 */
(function () {
  "use strict";

  var C = window.TAURUS || {};
  var root = document.getElementById("integrantes");
  if (!root) return;

  function el(tag, cls, t) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (t != null) n.textContent = t;
    return n;
  }

  function card(p) {
    var a = el("li", "person" + (p.diretor ? " person--head" : ""));
    if (p.foto) {
      var pic = el("div", "person__photo");
      var img = document.createElement("img");
      img.alt = "Foto de " + p.nome;
      img.loading = "lazy";
      img.addEventListener("error", function () { pic.remove(); });
      img.src = p.foto;
      pic.appendChild(img);
      a.appendChild(pic);
    }
    a.appendChild(el("h3", "person__name", p.nome));
    if (p.cargo) a.appendChild(el("p", "person__role", p.cargo));
    var meta = [(p.curso || "").replace(/^Engenharia /, "Eng. "), p.periodo ? p.periodo + " período" : ""].filter(Boolean).join(" · ");
    if (meta) a.appendChild(el("p", "person__meta", meta));
    if (p.linkedin) {
      var l = el("a", "person__link", "LinkedIn");
      l.href = p.linkedin;
      l.target = "_blank";
      l.rel = "noopener";
      l.setAttribute("aria-label", "LinkedIn de " + p.nome);
      a.appendChild(l);
    }
    return a;
  }

  var pessoas = C.membros || [];
  (C.departamentos || []).forEach(function (d) {
    var sec = el("section", "dep");
    sec.id = "dep-" + d.id;
    sec.appendChild(el("h2", "dep__name", d.nome));
    if (d.descricao) sec.appendChild(el("p", "dep__desc", d.descricao));
    var lista = pessoas.filter(function (p) { return p.departamento === d.id; });
    if (lista.length) {
      // diretor(a) primeiro
      lista.sort(function (a, b) { return (b.diretor ? 1 : 0) - (a.diretor ? 1 : 0); });
      var grid = el("ul", "dep__grid");
      lista.forEach(function (p) { grid.appendChild(card(p)); });
      sec.appendChild(grid);
    }
    root.appendChild(sec);
  });
})();
