const COPY = {
  tiktok: {
    title: "TikTok is off.",
    line: "Completely blocked. Nothing to see here.",
    exit: ["Go somewhere useful", "https://www.google.com/"],
  },
  threads: {
    title: "Threads is off.",
    line: "Completely blocked. Nothing to see here.",
    exit: ["Go somewhere useful", "https://www.google.com/"],
  },
  shorts: {
    title: "No Shorts.",
    line: "YouTube still works. Shorts don't.",
    exit: ["Back to YouTube", "https://www.youtube.com/"],
  },
  reels: {
    title: "No Reels.",
    line: "Instagram still works. Reels don't.",
    exit: ["Back to Instagram", "https://www.instagram.com/"],
  },
  fbreels: {
    title: "No Reels.",
    line: "Facebook still works. Reels don't.",
    exit: ["Back to Facebook", "https://www.facebook.com/"],
  },
};

const params = new URLSearchParams(location.search);
const what = params.get("what");
const copy = COPY[what];

const showBlocked = () => {
  if (!copy) return;
  document.getElementById("title").textContent = copy.title;
  document.getElementById("line").textContent = copy.line;
  const exit = document.getElementById("exit");
  exit.textContent = copy.exit[0];
  exit.href = copy.exit[1];
};

// YouTube marks videos that belong to the signed-in channel in the watch page
// data, so this follows the account (including private and unlisted videos).
const isOwnVideo = async (id) => {
  try {
    const response = await fetch(`https://www.youtube.com/watch?v=${id}`, {
      credentials: "include",
      signal: AbortSignal.timeout(10000),
    });
    return /"isOwnerViewing":\s*true/.test(await response.text());
  } catch {
    return false;
  }
};

const videoId = params.get("v");
if (what === "shorts" && /^[\w-]{11}$/.test(videoId || "")) {
  document.getElementById("title").textContent = "One moment.";
  document.getElementById("line").textContent = "Checking whether this Short is yours.";
  isOwnVideo(videoId).then((own) => {
    if (!own) return showBlocked();
    // The regular player shows this one video, without the Shorts feed.
    const watch = new URL("https://www.youtube.com/watch");
    watch.searchParams.set("v", videoId);
    if (params.get("lc")) watch.searchParams.set("lc", params.get("lc"));
    location.replace(watch.href);
  });
} else {
  showBlocked();
}
