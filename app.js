// O que a LP do Raio-X faz no navegador (versão estática de app/raio-x/Interacoes.tsx
// e componentes/cookies/Consentimento.tsx do site). O HTML já nasce no estado final
// da conversa, então sem JS nada fica escondido.
(function () {
  var PIXEL_ID = "1806794747028570"; // conjunto de dados "Imperiano Mind - site"
  var CHAVE = "im-cookies";
  var PASSOS = { m1: 1, typing: 2, m2: 3, m3: 4, clock: 5, stamp: 6 };
  var LIMPO = /^[a-z0-9_-]{1,40}$/i;
  var raiz = document.querySelector(".rx");
  if (!raiz) return;

  // ---- origem: quem chega com ?utm_source=meta&utm_campaign=x leva isso para o evento Contact
  var busca = new URLSearchParams(location.search);
  var origem = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) {
    var v = busca.get(k);
    if (v && LIMPO.test(v)) origem[k] = v;
  });

  // ---- anúncio de origem na própria mensagem do WhatsApp: quem veio de utm_content=video-02 manda
  // "...página do Raio-X (anúncio 02)...". Vale com ou sem aceite de cookies, nada vai para a Meta.
  var codigo = /^video-(\d{2})$/.exec(origem.utm_content || "");
  if (codigo) {
    var marca = " (anúncio " + codigo[1] + ")";
    Array.prototype.forEach.call(document.querySelectorAll("a[data-cta-raio-x]"), function (a) {
      try {
        var u = new URL(a.href);
        var texto = u.searchParams.get("text");
        if (!texto || texto.indexOf(marca) >= 0) return;
        texto = texto + marca; // no fim: vale para a página A ("do Raio-X") e para a B ("da demonstração")
        a.href = u.origin + u.pathname + "?text=" + encodeURIComponent(texto); // %20, não "+": o WhatsApp mostra o "+"
      } catch (e) {}
    });
  }

  // ---- cookies + pixel: sem aceite, nada vai para a Meta e o script nem é baixado
  function ler() { try { var v = localStorage.getItem(CHAVE); return v === "sim" || v === "nao" ? v : null; } catch (e) { return null; } }
  function gravar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }
  function carregarPixel() {
    if (window.fbq) return;
    var f = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
    window.fbq = f; window._fbq = f;
    var s = document.createElement("script");
    s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
    f("init", PIXEL_ID);
    f("track", "PageView");
  }
  var aviso = document.querySelector(".cs");
  var escolha = ler();
  if (escolha === "sim") carregarPixel();
  else if (escolha === null && aviso) aviso.hidden = false;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-cookies]");
    if (!b) return;
    var v = b.getAttribute("data-cookies");
    gravar(v);
    aviso.hidden = true;
    if (v === "sim") carregarPixel();
  });

  // ---- clique no botão do WhatsApp = contato iniciado (só conta se o pixel estiver aceito)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-cta-raio-x]");
    if (!a || !window.fbq) return;
    var dados = { content_name: a.getAttribute("data-onde") || "lp-raio-x" };
    for (var k in origem) dados[k] = origem[k];
    window.fbq("track", "Contact", dados);
  });

  // ---- conversa do hero: pergunta > digitando > resposta > vou ver > relógio de 72 h > carimbo
  var blocos = Array.prototype.slice.call(raiz.querySelectorAll("[data-chat]"));
  var horas = raiz.querySelector("[data-chat-horas]");
  var barra = raiz.querySelector("[data-chat-barra]");
  var timers = [], raf = 0;
  function mostrar(passo) {
    blocos.forEach(function (b) {
      var p = PASSOS[b.getAttribute("data-chat")] || 0;
      b.hidden = b.getAttribute("data-chat") === "typing" ? passo !== p : passo < p;
    });
  }
  function relogio(h) {
    if (horas) horas.textContent = String(h).padStart(2, "0");
    if (barra) barra.style.width = Math.round((h / 72) * 100) + "%";
  }
  function parar() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }
  function final() { parar(); mostrar(6); relogio(72); }
  function tocar() {
    parar(); mostrar(1); relogio(0);
    [[1300, 2], [2900, 3], [4300, 4], [5400, 5]].forEach(function (x) {
      timers.push(setTimeout(function () { mostrar(x[1]); }, x[0]));
    });
    timers.push(setTimeout(function () {
      var inicio = performance.now();
      function tick(agora) {
        var p = Math.min(1, (agora - inicio) / 2600);
        relogio(Math.round(72 * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
        else { mostrar(6); timers.push(setTimeout(tocar, 4600)); }
      }
      raf = requestAnimationFrame(tick);
    }, 5700));
  }
  var quieto = false;
  try { quieto = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (quieto) final(); else tocar();

  // ---- botão "Pausar animações" do rodapé
  var html = document.documentElement;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-parar-movimento]");
    if (!b) return;
    var pausar = !html.classList.contains("rx-sem-movimento");
    html.classList.toggle("rx-sem-movimento", pausar);
    b.setAttribute("aria-pressed", String(pausar));
    b.textContent = pausar ? "Retomar animações" : "Pausar animações";
    if (pausar) final(); else tocar();
  });
})();
