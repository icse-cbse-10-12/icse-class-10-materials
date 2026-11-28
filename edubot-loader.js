/* EduBot notice controller. Student AI is disabled; this file performs no network requests. */
(() => {
  const notice = document.getElementById("eduBotUnavailableNotice");
  function toggleEduBot(open) {
    if (!notice) return;
    notice.hidden = !Boolean(open);
    if (open) {
      notice.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      notice.focus({ preventScroll: true });
    }
  }
  window.toggleEduBot = toggleEduBot;
})();
