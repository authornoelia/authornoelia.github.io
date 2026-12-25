/* Carrusel de ediciones · Noelia Acuña Perdomo.
   Complemento independiente: conserva la cabecera y la lógica existente. */
(() => {
  "use strict";
  function makeEnglishReader(trigger) {
    const source = document.querySelector("#book-reader");
    if (!source || !trigger || typeof source.showModal !== "function") {
      if (trigger) trigger.disabled = true;
      return null;
    }
    const dialog = source.cloneNode(true);
    dialog.id = "book-reader-en";
    dialog.lang = "en";
    dialog.removeAttribute("open");
    dialog.setAttribute("aria-labelledby", "book-reader-en-title");
    const title = dialog.querySelector("#book-reader-title");
    title.id = "book-reader-en-title";
    title.textContent = "Tale of Lilies";
    // The global language switch must never translate the contents of the English book.
    dialog.querySelectorAll("[data-i18n], [data-i18n-label]").forEach(node => {
      node.removeAttribute("data-i18n");
      node.removeAttribute("data-i18n-label");
    });
    dialog.querySelector(".reader-header p").textContent = "Take a look at the English edition";
    dialog.querySelector(".reader-close").setAttribute("aria-label", "Close the book");
    dialog.querySelector(".reader-viewport").setAttribute("aria-label", "Book pages");
    dialog.querySelector(".reader-prev").textContent = "Previous";
    dialog.querySelector(".reader-next").textContent = "Turn page";
    dialog.querySelector(".reader-map-caption").textContent = "Map of the Kingdom of Agolea";
    dialog.querySelector(".reader-prologue-caption").textContent = "Prologue";
    const zoomLabels = dialog.querySelector(".reader-zoom").children;
    zoomLabels[0].textContent = "Enlarge pages";
    zoomLabels[1].textContent = "Reduce pages";
    dialog.querySelectorAll(".reader-spread").forEach(spread => { spread.lang = "en"; });
    dialog.querySelectorAll("img").forEach(img => {
      const path = img.getAttribute("src") || "";
      if (path.includes("mapa-agolea")) img.src = "images/mapa-agolea-en.webp";
      else if (path.includes("prologo")) img.src = "images/prologue-en.webp";
      else if (path.includes("cuento-de-lirios")) img.src = "images/tale-of-lilies.webp?v=2";
      img.loading = "lazy";
    });
    const mapImage = dialog.querySelector(".reader-map-full");
    mapImage.alt = "Illustrated double-page map of the Kingdom of Agolea";
    mapImage.width = 2047; mapImage.height = 1532; mapImage.loading = "eager";
    const prologueImage = dialog.querySelector(".reader-right-page img");
    prologueImage.alt = "Prologue of Tale of Lilies, page ix.";
    prologueImage.width = 798; prologueImage.height = 1256; prologueImage.loading = "eager";
    const transcript = dialog.querySelector(".reader-sr-only");
    if (transcript) transcript.innerHTML = `
      <h3>Prologue</h3>
      <p>The day I killed my sister was the sunniest in months.</p>
      <p>The air was thick with the cloying scent of spring, suffocating and sweet. My hair whipped into my eyes, blinding me, but it didn’t matter — I only caught fractured glimpses of her anyway. Her face was blotched and tear-streaked, flushed purple with the strain of holding on.</p>
      <p>Mum had braided her hair into perfect pigtails that morning, neat and tidy. Now, those braids barely swayed, even as she dangled in the air. Such a small, innocent detail against the weight of what was about to happen.</p>
      <p>My palms were slick. I tried to lift her, but she was heavier than I remembered. I used to tease her for sneaking sweets, calling her greedy – but she’d always laugh it off, stubborn as ever.</p>
      <p>Now, she was slipping.</p>
      <p>I screamed. I begged. Told her to hold still, to grip tighter. But her tiny fingers trembled, weakening, as my grip crushed hers in desperation.</p>`;
    document.body.append(dialog);

    const book = dialog.querySelector(".reader-book");
    const viewport = dialog.querySelector(".reader-viewport");
    const map = dialog.querySelector(".map-spread");
    const prologue = dialog.querySelector(".prologue-spread");
    const prev = dialog.querySelector(".reader-prev");
    const next = dialog.querySelector(".reader-next");
    const zoom = dialog.querySelector(".reader-zoom");
    const close = dialog.querySelector(".reader-close");
    const mapCaption = dialog.querySelector(".reader-map-caption");
    const prologueCaption = dialog.querySelector(".reader-prologue-caption");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let page = 0, busy = false, zoomed = false, turnTimer, frame;
    function refreshControls() {
      prev.disabled = busy || page === 0;
      next.disabled = busy || page === 1;
      zoom.disabled = busy;
      mapCaption.hidden = page !== 0;
      prologueCaption.hidden = page !== 1;
    }
    function showPage(index) {
      page = index;
      book.dataset.page = index === 0 ? "map" : "prologue";
      map.hidden = index !== 0;
      prologue.hidden = index !== 1;
      refreshControls();
    }
    function resetZoom() {
      zoomed = false;
      viewport.classList.remove("is-zoomed");
      zoom.setAttribute("aria-pressed", "false");
      zoom.children[0].hidden = false;
      zoom.children[1].hidden = true;
      viewport.scrollLeft = viewport.scrollTop = 0;
    }
    function cancelAnimation() {
      clearTimeout(turnTimer);
      cancelAnimationFrame(frame);
      book.classList.remove("opening", "animating", "flipping-forward", "flipping-back");
      busy = false;
    }
    function animate(type, duration, onComplete) {
      busy = true;
      refreshControls();
      book.classList.add(type);
      // Force the initial pose to be drawn before rotating the hinged leaf.
      void book.offsetWidth;
      frame = requestAnimationFrame(() => {
        book.classList.add("animating");
        turnTimer = setTimeout(() => {
          cancelAnimation();
          refreshControls();
          if (onComplete) onComplete();
        }, duration);
      });
    }
    function openBook() {
      if (dialog.open) return;
      cancelAnimation();
      resetZoom();
      showPage(0);
      dialog.querySelectorAll("img").forEach(img => { img.loading = "eager"; });
      dialog.showModal();
      document.body.classList.add("reader-open");
    }
    function goTo(index) {
      if (!dialog.open || busy || index === page || index < 0 || index > 1) return;
      const type = index === 1 ? "flipping-forward" : "flipping-back";
      if (motion.matches || zoomed) {
        showPage(index);
        if (zoomed) viewport.scrollLeft = index === 1 ? viewport.scrollWidth : 0;
        return;
      }
      book.classList.add(type);
      showPage(index);
      animate(type, 860);
    }
    function toggleZoom() {
      if (busy) return;
      zoomed = !zoomed;
      viewport.classList.toggle("is-zoomed", zoomed);
      zoom.setAttribute("aria-pressed", String(zoomed));
      zoom.children[0].hidden = zoomed;
      zoom.children[1].hidden = !zoomed;
      viewport.scrollLeft = zoomed && page === 1 ? viewport.scrollWidth : 0;
      viewport.scrollTop = 0;
    }
    trigger.addEventListener("click", openBook);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      cancelAnimation();
      resetZoom();
      showPage(0);
      document.body.classList.remove("reader-open");
      trigger.focus({preventScroll: true});
    });
    prev.addEventListener("click", () => goTo(0));
    next.addEventListener("click", () => goTo(1));
    zoom.addEventListener("click", toggleZoom);
    book.addEventListener("click", event => {
      if (busy || zoomed) return;
      const rect = book.getBoundingClientRect();
      const relative = (event.clientX - rect.left) / rect.width;
      if (relative > .5 && page === 0) goTo(1);
      else if (relative < .5 && page === 1) goTo(0);
    });
    dialog.addEventListener("keydown", event => {
      if (zoomed && event.target === viewport) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(event.key === "ArrowRight" ? 1 : 0);
      }
    });
    let touchStart = null;
    book.addEventListener("touchstart", event => {
      if (zoomed || event.touches.length !== 1) return;
      touchStart = {x:event.touches[0].clientX, y:event.touches[0].clientY};
    }, {passive:true});
    book.addEventListener("touchend", event => {
      if (!touchStart || zoomed) return;
      const dx = event.changedTouches[0].clientX - touchStart.x;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(dx < 0 ? 1 : 0);
    }, {passive:true});
    book.addEventListener("touchcancel", () => { touchStart = null; });
    return dialog;
  }
  function mirrorEnglishSection() {
    const section = document.querySelector("#tale-of-lilies");
    if (!section || section.classList.contains("novel-layout-en")) return;

    // Retain the author's current English synopsis and purchase URLs.
    const synopsis = section.querySelector(".synopsis");
    const purchases = section.querySelector(".purchase-links");
    if (!synopsis || !purchases) return;
    const kindle = section.querySelector(".kindle-availability");
    const localNote = section.querySelector(".nota-canarias");

    const story = document.createElement("div");
    story.className = "novel-story";
    const storyTitle = document.createElement("h3");
    storyTitle.textContent = "Synopsis";
    // The old quotation is replaced by the author's newly chosen quotation.
    synopsis.querySelectorAll("blockquote").forEach(quote => quote.remove());
    story.append(storyTitle, synopsis);

    const quote = document.createElement("div");
    quote.className = "novel-quote";
    const genre = document.createElement("p");
    genre.className = "eyebrow";
    genre.textContent = "Romantic fantasy";
    const quoteHeading = document.createElement("h2");
    quoteHeading.id = "english-book-title";
    quoteHeading.textContent = "“I would have looked for you.”";
    quote.append(genre, quoteHeading, purchases);
    if (kindle) quote.append(kindle);
    if (localNote) quote.append(localNote);

    // Mirror the same two-column layout. The cover remains exclusively in the hero.
    section.classList.remove("english-band");
    section.classList.add("novel-layout", "novel-layout-en");
    section.removeAttribute("aria-labelledby");
    section.setAttribute("aria-label", "Tale of Lilies — English edition");
    section.lang = "en";
    section.replaceChildren(story, quote);
  }

  function init() {
    const hero = document.querySelector(".hero");
    const spanish = hero && hero.querySelector(".hero-inner");
    if (!hero || !spanish || hero.classList.contains("hero-editions")) return;

    const style = document.createElement("style");
    style.textContent = `
      .hero.hero-editions { display:grid; grid-template-columns:minmax(0,1fr);
        grid-template-rows:minmax(0,1fr) auto; align-items:center; position:relative; }
      .hero-editions > .edition-slide {
        grid-column:1; grid-row:1; align-self:center; min-width:0; width:100%;
        position:relative; opacity:0; visibility:hidden; pointer-events:none;
        transform:translateX(12px); transition:opacity .66s ease, transform .66s ease,
        visibility 0s linear .66s; }
      .hero-editions > .edition-slide.is-current {
        opacity:1; visibility:visible; pointer-events:auto; transform:translateX(0);
        transition:opacity .66s ease, transform .66s ease, visibility 0s; }
      .hero-editions > .edition-slide:not(.is-current) { z-index:0; }
      .hero-editions > .edition-slide.is-current { z-index:1; }
      .hero-editions .hero-english-title {
        text-align:center; font-family:var(--section-type,"Bodoni Moda",Georgia,serif);
        font-weight:400; font-feature-settings:"liga" 1,"kern" 1; letter-spacing:normal;
        color:var(--cover-title-colour,#ffe9ed); text-shadow:0 2px 26px #16091ecf;
        display:flex; flex-direction:column; justify-content:center; width:100%;
        max-width:590px; aspect-ratio:1127/648; margin:0 auto; line-height:.9;
      }
      .hero-english-title .tale-line { font-size:clamp(3.2rem,7.2vw,7.1rem); white-space:nowrap; }
      .hero-english-title .tale-of { font-size:.57em; vertical-align:baseline; margin-left:.04em; }
      .hero-english-title .lilies-line { font-size:clamp(4.7rem,10.8vw,10.25rem); }
      .hero-english-title .tale-title-art { display:none; }
      @supports ((mask-image:url("images/title-tale-of-lilies.webp")) or (-webkit-mask-image:url("images/title-tale-of-lilies.webp"))) {
        .hero-editions .hero-english-title {
          position:relative; aspect-ratio:1012/637; display:block;
        }
        .hero-english-title .tale-line,.hero-english-title .lilies-line {
          position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap;
        }
        .hero-english-title .tale-title-art {
          display:block; width:100%; aspect-ratio:1012/637;
          background-color:var(--cover-title-colour,#ffe9ed);
          -webkit-mask:url("images/title-tale-of-lilies.webp") center / contain no-repeat;
          mask:url("images/title-tale-of-lilies.webp") center / contain no-repeat;
          mask-mode:alpha;
        }
      }
      .hero-editions .english-hero-book { display:grid; place-items:center; }
      /* Same physical size and lighting as the Spanish mockup; retain the uploaded artwork. */
      .hero-editions .english-hero-edition img {
        object-fit:contain; scale:.984; transform-origin:center bottom;
        filter:contrast(1.25) saturate(.88) drop-shadow(22px 24px 23px #09050ec2) drop-shadow(0 0 25px #e2c6e020);
      }
      .hero-editions .english-hero-edition:hover img,.hero-editions .english-hero-edition:focus-visible img {
        filter:contrast(1.25) saturate(.88) drop-shadow(25px 27px 24px #09050ec2) drop-shadow(0 0 25px #e4c5f048);
      }
      #tale-of-lilies .english-art img {
        filter:contrast(1.25) saturate(.88) drop-shadow(8px 10px 12px #1008199c);
      }
      /* English trim size: exactly the proportions of the supplied prologue page.
         The map remains full bleed and the prologue retains every line and its page number. */
      #book-reader-en .reader-book {
        width:min(100%,1040px,calc((96svh - 190px) * 1.270700637));
        aspect-ratio:1596 / 1256;
      }
      #book-reader-en .reader-right-page img,
      #book-reader-en .prologue-underlap img { object-fit:fill; }
      #book-reader-en .reader-viewport.is-zoomed .reader-book {
        width:clamp(820px,100%,1120px); max-width:none;
      }
      @media(max-width:600px) {
        #book-reader-en .reader-book { width:100%; }
        #book-reader-en .reader-viewport.is-zoomed .reader-book { width:820px; }
      }
      /* A plain availability link, not an altered Amazon trademark asset. */
      .kindle-availability {
        display:flex; align-items:center; justify-content:flex-start;
        margin:12px 0 15px; line-height:1.35;
      }
      .hero-editions .kindle-availability { justify-content:center; margin:15px 0 0; }
      #tale-of-lilies .kindle-availability { margin:10px 0 13px; }
      .kindle-availability .kindle-mention {
        display:inline-flex; align-items:baseline; gap:.3em;
        background:none; border:none; padding:0; color:#70497e;
        font:500 .78rem/1.35 var(--sans,Arial,sans-serif);
        letter-spacing:.025em; text-decoration:none;
      }
      .hero-editions .kindle-availability .kindle-mention { color:#e4c9ef; }
      .kindle-mention strong { font-size:1.05rem; font-weight:600; letter-spacing:0; }
      .kindle-mention:hover { text-decoration:underline; text-underline-offset:3px; }
      .kindle-mention:focus-visible { outline:2px solid currentColor; outline-offset:4px; }
      /* Mirror the original Cuento de Lirios layout, without a dividing line. */
      #tale-of-lilies.novel-layout-en {
        grid-template-columns:minmax(0,1.13fr) minmax(0,.87fr);
        margin-top:clamp(54px,7vw,100px);
        padding:0;
        border:0;
        align-items:center;
      }
      #tale-of-lilies.novel-layout-en .novel-story,
      #tale-of-lilies.novel-layout-en .novel-quote { min-width:0; }
      #tale-of-lilies.novel-layout-en .kindle-availability { justify-content:center; }
      #tale-of-lilies.novel-layout-en .kindle-mention { color:#e4c9ef; }
      #tale-of-lilies.novel-layout-en .nota-canarias { text-align:center; }
      /* Explicit edition labels immediately above the corresponding purchase buttons. */
      .novel-quote .edition-section-label {
        margin:22px 0 0;
        color:#eed9fb;
        font:400 clamp(1.05rem,1.6vw,1.38rem)/1.35 var(--section-type,Georgia,serif);
        letter-spacing:.045em; text-transform:uppercase; text-align:center;
      }
      .novel-quote .edition-section-label + .purchase-links { margin-top:10px; }
      @media(max-width:600px) {
        .novel-quote .edition-section-label { margin-top:18px; font-size:1.16rem; }
      }
      @media(max-width:600px) {
        #tale-of-lilies.novel-layout-en { grid-template-columns:minmax(0,1fr); margin-top:48px; }
      }
      .hero-editions .english-hero-actions { flex-wrap:wrap; gap:9px; }
      .hero-editions .english-hero-actions .boton { padding-inline:clamp(12px,1.35vw,22px); }
      .hero-editions .edition-arrow { position:absolute; top:50%; transform:translateY(-50%);
        z-index:5; border:1px solid #e8cdeb72; background:#22162f96; color:#f8e9fa;
        display:grid; place-items:center; width:46px; height:46px; border-radius:50%;
        padding:0; cursor:pointer; box-shadow:0 2px 14px #150b2366; }
      .hero-editions .edition-arrow:hover,.hero-editions .edition-arrow:focus-visible {
        background:#795783; border-color:#f5ddf6; }
      .hero-editions .edition-arrow::after { content:""; width:11px; height:11px;
        border-top:1.75px solid currentColor; border-right:1.75px solid currentColor;
        transform:translateX(-1px) rotate(45deg); }
      .hero-editions .edition-prev { left:clamp(9px,2vw,30px); }
      .hero-editions .edition-prev::after { transform:translateX(1px) rotate(-135deg); }
      .hero-editions .edition-next { right:clamp(9px,2vw,30px); }
      .hero-editions .edition-controls { grid-column:1; grid-row:2; justify-self:center; z-index:5;
        display:flex; align-items:center; justify-content:center; gap:7px; margin:-8px 0 18px; position:relative; }
      .hero-editions .edition-dot,.hero-editions .edition-pause {
        display:grid; place-items:center; min-width:40px; min-height:40px; padding:0;
        border:0; background:transparent; color:#f2d9f6; cursor:pointer; }
      .hero-editions .edition-dot::before { content:""; width:8px; height:8px;
        border:1px solid #e5c4eb; border-radius:50%; transition:background .3s; }
      .hero-editions .edition-dot[aria-pressed="true"]::before { background:#f2d9f6; box-shadow:0 0 10px #d8b8ea88; }
      .hero-editions .edition-pause { margin-left:3px; border-left:1px solid #bc9cce55; }
      .hero-editions .edition-pause span { display:block; width:10px; height:12px;
        border-left:2px solid currentColor; border-right:2px solid currentColor; }
      .hero-editions .edition-pause.is-paused span { width:0; height:0; border-top:6px solid transparent;
        border-bottom:6px solid transparent; border-right:0; border-left:9px solid currentColor; }
      .hero-editions .edition-dot:focus-visible,.hero-editions .edition-pause:focus-visible,
      .hero-editions .edition-arrow:focus-visible { outline:2px solid #f5ddf6; outline-offset:3px; }
      @media(max-width:830px) {
        .hero-editions .edition-arrow { width:41px; height:41px; }
        .hero-editions .edition-prev { left:7px; }
        .hero-editions .edition-next { right:7px; }
        .hero-editions > .edition-slide { padding-inline:7%; }
      }
      @media(max-width:600px) {
        .hero-editions .edition-arrow { top:clamp(146px,30vw,185px); width:40px; height:40px; }
        .hero-editions > .edition-slide { padding-inline:7%; padding-bottom:30px; }
        .hero-editions .hero-english-title { max-width:100%; }
        .hero-english-title .tale-line { font-size:clamp(3rem,12.4vw,5.2rem); }
        .hero-english-title .lilies-line { font-size:clamp(4.5rem,18.3vw,7.9rem); }
        .hero-editions .english-hero-actions .boton { padding:11px 11px; }
        .hero-editions .edition-controls { margin:-5px 0 13px; }
      }
      @media(prefers-reduced-motion:reduce) {
        .hero-editions > .edition-slide { transition:none; transform:none; }
      }
    `;
    document.head.append(style);

    // Reutilizar la portada actual de la edición inglesa.
    const englishCover = document.querySelector("#tale-of-lilies .english-art img");
    const english = document.createElement("div");
    english.className = "hero-inner edition-slide edition-slide-en";
    english.lang = "en";
    english.innerHTML = `
      <div class="hero-book english-hero-book">
        <button class="hero-book-trigger english-hero-edition" type="button" aria-haspopup="dialog" aria-controls="book-reader-en" aria-label="Open Tale of Lilies and read a sample">
          <img alt="Tale of Lilies by Noelia Acuña Perdomo" width="1096" height="1909">
          <span class="book-preview-hint"><span class="book-preview-icon" aria-hidden="true"></span><span>Look inside</span></span>
        </button>
      </div>
      <div class="hero-copy">
        <h2 class="hero-english-title"><span class="tale-line">TALE <span class="tale-of">OF</span></span><span class="lilies-line">LILIES</span><span class="tale-title-art" aria-hidden="true"></span></h2>
        <p class="hero-hook">What if all the fairy tales were real?</p>
        <p class="hero-lede">Delaira only wants to leave her past behind. Little does she know that beyond her village awaits a kingdom of secrets, an ancient magic and a truth that could change everything.</p>
        <p class="hero-tagline">The romantasy you won’t be able to put down</p>
        <div class="hero-actions english-hero-actions">
          <a class="boton primary" href="https://amzn.eu/d/06IBUr27" target="_blank" rel="noopener noreferrer">Ebook</a>
          <a class="boton primary" href="https://www.amazon.es/dp/B0HXHQZQSH" target="_blank" rel="noopener noreferrer">Paperback</a>
          <a class="boton secondary english-hero-synopsis" href="#tale-of-lilies">Read synopsis</a>
        </div>
        <p class="kindle-availability"><a class="kindle-mention" href="https://amzn.eu/d/06IBUr27" target="_blank" rel="noopener noreferrer" aria-label="Tale of Lilies · Available on Kindle+">Available on <strong>Kindle+</strong></a></p>
      </div>`;
    const refreshedCover = "images/tale-of-lilies.webp?v=2";
    if (englishCover) englishCover.src = refreshedCover;
    english.querySelector("img").src = refreshedCover;
    // Aprovechar los enlaces de compra existentes, si ya están configurados.
    const existing = document.querySelectorAll("#tale-of-lilies .purchase-links a");
    existing.forEach(link => {
      const label = link.textContent.trim().toLowerCase();
      if (label === "ebook" || label === "paperback") {
        const a = [...english.querySelectorAll(".english-hero-actions a")].find(x => x.textContent.trim().toLowerCase() === label);
        if (a) a.href = link.href;
      }
    });
    english.querySelector(".english-hero-synopsis").addEventListener("click", () => {
      const details = document.querySelector("#tale-of-lilies details");
      if (details) details.open = true;
    });

    // Add the Spanish ebook alongside the existing physical edition and bookshops.
    const spanishEbookUrl = "https://www.amazon.es/dp/B0HTKRKQ7L";
    [spanish.querySelector(".hero-actions"), document.querySelector("#cuento-de-lirios .purchase-links")].filter(Boolean).forEach(group => {
      if ([...group.querySelectorAll("a")].some(link => link.getAttribute("href")?.includes("B0HTKRKQ7L"))) return;
      const ebook = document.createElement("a");
      ebook.className = group.classList.contains("hero-actions") ? "boton primary" : "boton";
      ebook.href = spanishEbookUrl;
      ebook.target = "_blank";
      ebook.rel = "noopener noreferrer";
      ebook.textContent = "Ebook";
      const firstLink = group.querySelector("a");
      if (firstLink) firstLink.insertAdjacentElement("afterend", ebook);
      else group.append(ebook);
    });

    // A second independent reader; the Spanish original and its event handlers are untouched.
    const englishReader = makeEnglishReader(english.querySelector(".english-hero-edition"));
    const lowerPurchase = document.querySelector("#tale-of-lilies .purchase-links");
    if (lowerPurchase && !document.querySelector("#tale-of-lilies .kindle-availability")) {
      const note = document.createElement("p");
      note.className = "kindle-availability";
      note.innerHTML = '<a class="kindle-mention" href="https://amzn.eu/d/06IBUr27" target="_blank" rel="noopener noreferrer" aria-label="Tale of Lilies · Available on Kindle+">Available on <strong>Kindle+</strong></a>';
      lowerPurchase.insertAdjacentElement("afterend", note);
    }

    mirrorEnglishSection();

    // Name each edition independently of the visitor's language.
    const editionLabels = [
      { id:"cuento-de-lirios", es:"Edición en español", en:"Spanish edition" },
      { id:"tale-of-lilies", es:"Edición en inglés", en:"English edition" }
    ].map(edition => {
      const group = document.querySelector("#" + edition.id + " .novel-quote");
      const purchase = group?.querySelector(".purchase-links");
      if (!group || !purchase) return null;
      let label = group.querySelector(".edition-section-label");
      if (!label) {
        label = document.createElement("p");
        label.className = "edition-section-label";
        purchase.insertAdjacentElement("beforebegin", label);
      }
      return {...edition, label};
    }).filter(Boolean);

    spanish.classList.add("edition-slide", "edition-slide-es", "is-current");
    spanish.setAttribute("role", "group");
    spanish.setAttribute("aria-label", "Cuento de Lirios");
    english.setAttribute("role", "group");
    english.setAttribute("aria-label", "Tale of Lilies");
    english.inert = true;
    english.setAttribute("aria-hidden", "true");
    hero.append(english);
    hero.classList.add("hero-editions");
    hero.removeAttribute("aria-labelledby");
    hero.setAttribute("role", "region");
    hero.setAttribute("aria-roledescription", "carousel");

    const make = (cls, desc) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("aria-label", desc);
      return b;
    };
    const previous = make("edition-arrow edition-prev", "Edición anterior");
    const next = make("edition-arrow edition-next", "Siguiente edición");
    const controls = document.createElement("div");
    controls.className = "edition-controls";
    controls.setAttribute("role", "group");
    const dots = [make("edition-dot", "Mostrar Cuento de Lirios"), make("edition-dot", "Mostrar Tale of Lilies")];
    const pause = make("edition-pause", "Pausar carrusel");
    pause.innerHTML = '<span aria-hidden="true"></span>';
    controls.append(...dots, pause);
    hero.append(previous, next, controls);

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const slides = [spanish, english];
    let index = 0, paused = motion.matches, hover = false, focusInside = false, inViewport = true;
    let timer = null;
    const INTERVAL = 12000;
    function language() {
      const en = document.documentElement.lang === "en";
      editionLabels.forEach(({label, es, en:englishText}) => {
        label.textContent = en ? englishText : es;
        label.lang = en ? "en" : "es";
      });
      hero.setAttribute("aria-label", en ? "Featured editions" : "Ediciones destacadas");
      controls.setAttribute("aria-label", en ? "Carousel controls" : "Controles del carrusel");
      previous.setAttribute("aria-label", en ? "Previous edition" : "Edición anterior");
      next.setAttribute("aria-label", en ? "Next edition" : "Siguiente edición");
      dots[0].setAttribute("aria-label", en ? "Show Cuento de Lirios" : "Mostrar Cuento de Lirios");
      dots[1].setAttribute("aria-label", en ? "Show Tale of Lilies" : "Mostrar Tale of Lilies");
      pause.setAttribute("aria-label", paused
        ? (en ? "Resume automatic rotation" : "Reanudar cambio automático")
        : (en ? "Pause automatic rotation" : "Pausar cambio automático"));
      pause.title = pause.getAttribute("aria-label");
      pause.classList.toggle("is-paused", paused);
      pause.setAttribute("aria-pressed", String(paused));
    }
    function select(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((slide, n) => {
        const active = n === index;
        slide.classList.toggle("is-current", active);
        slide.inert = !active;
        if (active) slide.removeAttribute("aria-hidden");
        else slide.setAttribute("aria-hidden", "true");
        dots[n].setAttribute("aria-pressed", String(active));
      });
    }
    function allowed() {
      return !paused && !hover && !focusInside && inViewport && !document.hidden &&
        !document.querySelector("#book-reader[open], #book-reader-en[open]");
    }
    function schedule() {
      clearTimeout(timer);
      timer = null;
      if (allowed()) {
        timer = setTimeout(() => {
          if (allowed()) select(index + 1);
          schedule();
        }, INTERVAL);
      }
    }

    previous.addEventListener("click", () => { select(index - 1); schedule(); });
    next.addEventListener("click", () => { select(index + 1); schedule(); });
    dots.forEach((b, n) => b.addEventListener("click", () => { select(n); schedule(); }));
    pause.addEventListener("click", () => { paused = !paused; language(); schedule(); });
    hero.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") { hover = true; schedule(); }
    });
    hero.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse") { hover = false; schedule(); }
    });
    hero.addEventListener("focusin", () => { focusInside = true; schedule(); });
    hero.addEventListener("focusout", event => {
      if (!hero.contains(event.relatedTarget)) { focusInside = false; schedule(); }
    });
    hero.addEventListener("keydown", event => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        if (event.target.closest(".edition-controls,.edition-arrow")) {
          event.preventDefault();
          select(index + (event.key === "ArrowRight" ? 1 : -1));
          schedule();
        }
      }
    });
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener?.("change", event => {
      if (event.matches) paused = true;
      language(); schedule();
    });
    // Changing the site's language immediately features the matching edition.
    new MutationObserver(() => {
      select(document.documentElement.lang === "en" ? 1 : 0);
      language();
      schedule();
    }).observe(document.documentElement, {attributes:true, attributeFilter:["lang"]});
    // Re-select the matching edition even if the visitor presses the already active language.
    document.querySelectorAll("[data-lang]").forEach(button => {
      button.addEventListener("click", () => {
        select(button.dataset.lang === "en" ? 1 : 0);
        language();
        schedule();
      });
    });
    [document.querySelector("#book-reader"), englishReader].filter(Boolean).forEach(reader => {
      new MutationObserver(schedule).observe(reader, {attributes:true, attributeFilter:["open"]});
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        inViewport = entries[0].isIntersecting;
        schedule();
      }, {threshold:.15}).observe(hero);
    }
    select(document.documentElement.lang === "en" ? 1 : 0);
    language();
    schedule();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
