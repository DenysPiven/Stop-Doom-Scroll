(() => {
  const { install, hide } = window.__stopDoomScroll;

  // /reels/, /reel/<id>/, /<username>/reels/, /<username>/reel/<id>/
  const isBlockedUrl = (url) => /^\/([^/]+\/)?reels?(\/|$)/i.test(url.pathname);

  const REEL_LINK = 'a[href*="/reel/"], a[href*="/reels/"], a[href$="/reels"]';

  // Feed posts keep a zero-height box, see instagram.css.
  const collapse = (article) => article.setAttribute("data-sds-collapsed", "");

  const sweep = () => {
    document.querySelectorAll(REEL_LINK).forEach((a) => {
      // Feed post that is a reel → remove the whole post.
      const article = a.closest("article");
      if (article) return collapse(article);
      // Sidebar / bottom nav item, profile tab, explore or grid tile.
      hide(a.closest('[role="listitem"], li') || a);
    });

    // Feed videos can be reels without a visible /reel/ link: hide posts
    // whose video sits under the reels audio attribution.
    document.querySelectorAll('article a[href*="/reels/audio/"]').forEach((a) => {
      collapse(a.closest("article"));
    });

    // Reels shared in Direct messages: a message bubble with the reels icon
    // and no link (Instagram opens them via a click handler).
    document.querySelectorAll(DM_REEL_ICON).forEach((icon) => {
      hide(icon.closest('[role="article"]') || icon.closest('[role="button"]'));
    });
  };

  // aria-label of the reels icon across locales.
  const DM_REEL_ICON = ["Clip", "Reel", "Reels", "Рілс", "Рілси", "Reels-відео"]
    .map((l) => `[role="main"] svg[aria-label="${l}"]`)
    .join(", ");

  // Block clicks on DM reel bubbles even if hiding fails.
  for (const type of ["click", "mousedown", "pointerdown", "touchstart", "keydown"]) {
    window.addEventListener(
      type,
      (e) => {
        if (type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
        const target = e.target instanceof Element ? e.target : null;
        const bubble = target?.closest('[role="button"], [role="article"]');
        if (bubble && bubble.querySelector(DM_REEL_ICON.replaceAll('[role="main"] ', ""))) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      { capture: true, passive: false }
    );
  }

  // Instagram requests the next page only when the page actually scrolls. If
  // collapsed reels leave the feed too short to scroll past the loader, it
  // waits forever, so nudge the page by 1px until new posts arrive.
  const LOADER = '[data-visualcompletion="loading-state"]';
  const MAX_NUDGES = 8;
  let lastPost = null;
  let nudges = 0;
  setInterval(() => {
    if (document.hidden || location.pathname !== "/") return;
    if (!document.querySelector("article[data-sds-collapsed]")) return;
    const post = [...document.querySelectorAll("article")].at(-1);
    if (post !== lastPost) {
      lastPost = post;
      nudges = 0;
      return;
    }
    if (nudges >= MAX_NUDGES) return;
    const waiting = [...document.querySelectorAll(LOADER)].some((el) => {
      const { top, bottom, height } = el.getBoundingClientRect();
      return height > 0 && bottom > 0 && top < innerHeight;
    });
    if (!waiting) return;
    nudges += 1;
    // Step back on the next frames: a page left off the top would be dragged
    // down by scroll anchoring as posts arrive.
    const before = scrollY;
    const by = (top) => scrollBy({ top, behavior: "instant" });
    by(1);
    if (scrollY === before) by(-1);
    const moved = scrollY - before;
    requestAnimationFrame(() => requestAnimationFrame(() => by(-moved)));
  }, 1000);

  install({ what: "reels", isBlockedUrl, sweep });
})();
