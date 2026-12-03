(() => {
  "use strict";

  const installCard = document.getElementById("pwaInstallCard");
  const installAction = document.getElementById("pwaInstallAction");
  const installDescription = document.getElementById("pwaInstallDescription");
  const iosGuide = document.getElementById("pwaIosInstallGuide");
  const installHelpSection = document.getElementById("pwaInstallHelpSection");
  const iosSettingsLink = document.getElementById("pwaIosInstallSettingsLink");
  const offlineNotice = document.getElementById("offlineNotice");

  const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const isAppleMobile = () => {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  };

  const isAppleMobileSafari = () => {
    const ua = navigator.userAgent || "";
    return isAppleMobile() &&
      /Safari/i.test(ua) &&
      !/(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo)/i.test(ua);
  };

  const updateConnection = () => {
    if (!offlineNotice) return;
    offlineNotice.hidden = navigator.onLine !== false;
  };

  window.addEventListener("online", updateConnection);
  window.addEventListener("offline", updateConnection);
  updateConnection();

  if (isStandalone() && installCard) installCard.hidden = true;

  if (!isStandalone() && isAppleMobileSafari() && installCard && iosGuide) {
    installCard.hidden = false;
    installDescription.textContent = "iPhone and iPad installation steps are available in Website Settings.";
    if (iosSettingsLink) iosSettingsLink.hidden = false;
    if (installHelpSection) installHelpSection.hidden = false;
    iosGuide.hidden = false;
    installAction.hidden = true;
  }

  document.addEventListener("icse:pwa-install-ready", () => {
    if (installCard) installCard.hidden = false;
    if (installAction) installAction.hidden = false;
    if (iosGuide) iosGuide.hidden = true;
    if (installHelpSection) installHelpSection.hidden = true;
    if (iosSettingsLink) iosSettingsLink.hidden = true;
  });

  document.addEventListener("icse:pwa-installed", () => {
    if (installCard) installCard.hidden = true;
    if (installHelpSection) installHelpSection.hidden = true;
  });

  if (!("serviceWorker" in navigator)) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  let registration = null;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });

  const registerWorker = async () => {
    try {
      registration = await navigator.serviceWorker.register("./sw.js", {
        scope: "./",
        updateViaCache: "none"
      });
      await registration.update().catch(() => {});
    } catch (error) {
      console.warn("Service worker registration failed:", error);
    }
  };

  if (document.readyState === "complete") {
    registerWorker();
  } else {
    window.addEventListener("load", registerWorker, { once: true });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && registration) {
      registration.update().catch(() => {});
    }
  });
})();
