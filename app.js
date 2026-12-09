(() => {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const colorPreference = window.matchMedia("(prefers-color-scheme: dark)");
  const themeKey = "spark-setup-theme";
  let savedTheme;

  try {
    savedTheme = localStorage.getItem(themeKey);
  } catch {
    savedTheme = null;
  }

  if (savedTheme !== "dark" && savedTheme !== "light") savedTheme = null;

  const applyTheme = () => {
    const theme = savedTheme || (colorPreference.matches ? "dark" : "light");
    root.dataset.theme = theme;
    themeToggle.textContent = theme === "dark" ? "Light theme" : "Dark theme";
  };

  applyTheme();
  themeToggle.hidden = false;
  colorPreference.addEventListener("change", applyTheme);
  themeToggle.addEventListener("click", () => {
    savedTheme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme();
    try {
      localStorage.setItem(themeKey, savedTheme);
    } catch {
      return;
    }
  });

  const toc = document.getElementById("toc");
  const tocRail = toc.closest(".toc-rail");
  const tocToggle = document.getElementById("toc-toggle");
  const mobile = window.matchMedia("(max-width: 900px)");
  const links = Array.from(toc.querySelectorAll(".toc-link"));
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  const topbar = document.querySelector(".topbar");
  let active = -1;
  let drawerOpen = false;
  let observer;
  let spyPoint = 0;
  let pendingFrame = 0;
  let wasAtBottom = false;

  const setDrawer = (open, returnFocus = false) => {
    drawerOpen = open;
    tocRail.classList.toggle("is-open", open);
    tocToggle.setAttribute("aria-expanded", String(open));
    if (returnFocus) tocToggle.focus();
  };

  const atBottom = () => window.scrollY + window.innerHeight >= root.scrollHeight - 4;

  const refreshSpy = () => {
    pendingFrame = 0;
    let next = chapters.length - 1;
    wasAtBottom = atBottom();
    if (!wasAtBottom) {
      while (next >= 0 && chapters[next].getBoundingClientRect().top > spyPoint + 1) next -= 1;
    }
    if (next === active) return;
    active = next;
    links.forEach((link, index) => {
      const current = index === active;
      link.classList.toggle("is-active", current);
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const scheduleSpy = () => {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(refreshSpy);
  };

  const observeChapters = () => {
    spyPoint = Math.min(topbar.offsetHeight + 28, window.innerHeight - 1);
    if ("IntersectionObserver" in window) {
      if (observer) observer.disconnect();
      const bottom = Math.max(0, window.innerHeight - spyPoint - 1);
      observer = new IntersectionObserver(scheduleSpy, { rootMargin: `-${spyPoint}px 0px -${bottom}px 0px` });
      chapters.forEach(chapter => observer.observe(chapter));
    }
    scheduleSpy();
  };

  tocToggle.hidden = false;
  tocToggle.addEventListener("click", () => {
    setDrawer(!drawerOpen);
    if (drawerOpen) (links[active] || links[0]).focus();
  });
  toc.addEventListener("click", event => {
    const link = event.target.closest(".toc-link");
    if (!link || !drawerOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setDrawer(false);
    const chapter = chapters[links.indexOf(link)];
    chapter.tabIndex = -1;
    chapter.focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", event => {
    if (drawerOpen && !tocRail.contains(event.target) && !tocToggle.contains(event.target)) setDrawer(false);
  });
  mobile.addEventListener("change", () => setDrawer(false));
  window.addEventListener("resize", observeChapters);
  window.addEventListener("scroll", () => {
    if (!observer || atBottom() !== wasAtBottom) scheduleSpy();
  }, { passive: true });
  root.classList.add("js");
  observeChapters();

  const search = document.getElementById("source-search");
  const sourceControls = search.closest(".source-controls");
  const count = document.getElementById("source-count");
  const empty = document.getElementById("source-empty");
  const filters = Array.from(sourceControls.querySelectorAll("[data-filter]"));
  const normalize = value => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const sources = Array.from(document.querySelectorAll(".source-card"), card => ({
    card,
    category: card.dataset.category,
    text: normalize(Array.from(card.querySelectorAll("h3, p, .source-tags > *"), part => part.textContent).join(" "))
  }));
  let category = "all";

  const showSources = () => {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    sources.forEach(({ card, category: sourceCategory, text }) => {
      const matches = (category === "all" || category === sourceCategory) && terms.every(term => text.includes(term));
      card.hidden = !matches;
      if (matches) shown += 1;
    });
    const message = `Showing ${shown} of ${sources.length} sources`;
    if (count.textContent !== message) count.textContent = message;
    empty.hidden = shown !== 0;
    scheduleSpy();
  };

  const selectCategory = value => {
    category = value;
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === category)));
    showSources();
  };

  filters.forEach(button => button.addEventListener("click", () => selectCategory(button.dataset.filter)));
  search.addEventListener("input", showSources);
  sourceControls.hidden = false;
  count.hidden = false;
  showSources();

  const revealCitation = hash => {
    const card = document.getElementById(hash.slice(1));
    if (!card || !card.matches(".source-card[hidden]")) return null;
    search.value = "";
    selectCategory("all");
    return card;
  };

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#ref-"]');
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) revealCitation(link.hash);
  });

  window.addEventListener("hashchange", () => {
    const card = revealCitation(location.hash);
    if (card) card.scrollIntoView();
    scheduleSpy();
  });

  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing) return;
    const editable = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
    if (event.key === "Escape" && drawerOpen) {
      event.preventDefault();
      setDrawer(false, true);
    } else if (event.key === "Escape" && search.value && (!editable || event.target === search)) {
      event.preventDefault();
      search.value = "";
      showSources();
    } else if (event.key === "/" && !editable && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      if (drawerOpen) setDrawer(false);
      search.focus();
    }
  });

  const copyStatus = document.getElementById("copy-status");

  const announce = message => {
    copyStatus.textContent = "";
    requestAnimationFrame(() => {
      copyStatus.textContent = message;
    });
  };

  document.querySelectorAll(".copy-anchor").forEach(button => {
    const label = button.getAttribute("aria-label");
    let reset;
    button.hidden = false;
    button.addEventListener("click", async () => {
      const url = new URL(location.href);
      url.search = "";
      url.hash = button.dataset.anchor;
      let message = "Copied";
      try {
        await navigator.clipboard.writeText(url.href);
      } catch {
        message = "Copy failed";
        history.replaceState(history.state, "", url.href);
      }
      clearTimeout(reset);
      button.textContent = message;
      button.setAttribute("aria-label", message);
      button.dataset.feedback = "";
      announce(message === "Copied" ? "Section link copied" : "Clipboard unavailable. The section link is in the address bar.");
      reset = setTimeout(() => {
        button.textContent = "Copy link";
        button.setAttribute("aria-label", label);
        delete button.dataset.feedback;
      }, 1500);
    });
  });

  const selectText = node => {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  document.querySelectorAll(".cmd-block").forEach(block => {
    const button = block.querySelector(".copy-cmd");
    const code = block.querySelector("pre code");
    if (!button || !code) return;
    const label = button.getAttribute("aria-label") || "Copy command";
    let reset;
    button.hidden = false;
    button.addEventListener("click", async () => {
      let message = "Copied";
      try {
        await navigator.clipboard.writeText(code.textContent.trim());
      } catch {
        message = "Copy failed";
        selectText(code);
      }
      clearTimeout(reset);
      button.textContent = message;
      button.setAttribute("aria-label", message);
      button.dataset.feedback = "";
      announce(message === "Copied" ? "Command copied" : "Clipboard unavailable. The command text is selected.");
      reset = setTimeout(() => {
        button.textContent = "Copy";
        button.setAttribute("aria-label", label);
        delete button.dataset.feedback;
      }, 1500);
    });
  });
})();
