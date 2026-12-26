// Fakes the Tauri backend so the real UI runs in a plain browser, for screenshots.
// Inject it before the page loads; `window.__demo` overrides fields of the status.
// Everything here is made up: no real person, machine, bot or chat.
(() => {
  const status = {
    locked: true,
    unlock_remaining_secs: null,
    lockout_secs: null,
    elevated: true,
    needs_setup: false,
    hello_available: true,
    hello_enabled: true,
    layers: ["firewall", "hosts", "políticas dos navegadores"].map((name) => ({ name, ok: true, error: null })),
    services: [
      { id: "instagram", name: "Instagram", enabled: true, domains: ["instagram.com"] },
      {
        id: "facebook",
        name: "Facebook",
        enabled: true,
        domains: ["facebook.com", "fb.com", "fb.me", "messenger.com"],
      },
      { id: "twitter", name: "Twitter (X)", enabled: true, domains: ["x.com", "twitter.com", "t.co"] },
      { id: "whatsapp", name: "WhatsApp", enabled: false, domains: ["whatsapp.com", "whatsapp.net", "wa.me"] },
    ],
    custom_domains: ["reddit.com", "twitch.tv"],
    custom_apps: ["discord.exe"],
    unlock_minutes: 15,
    schedule: null,
    watchdog: true,
    event_count: 6,
    data_dir: "C:\\ProgramData\\Porteiro",
    ...window.__demo,
  };

  const at = (hour, minute) => new Date().setHours(hour, minute, 0, 0);
  const events = [
    [at(9, 42), "relock", "a janela de liberação expirou", false],
    [at(9, 27), "unlock_ok", "acesso liberado por 15 min", true],
    [at(9, 26), "auth_fail", "senha incorreta ao liberar o acesso (4 tentativas restantes)", true],
    [at(9, 3), "tamper", "bloqueio alterado fora do app: hosts", true],
    [at(8, 58), "blocked_app", "discord.exe encerrado enquanto bloqueado", false],
    [at(8, 55), "app_start", "app iniciado", false],
  ].map(([at_ms, kind, detail, shots], i) => ({
    id: `demo-${i}`,
    at_ms,
    kind,
    detail,
    shots: shots ? [`demo-${i}-cam.jpg`, `demo-${i}-screen.jpg`] : [],
  }));

  const telegram = {
    connected: true,
    bot_username: "porteiro_demo_bot",
    chats: [{ id: 1, name: "Celular de demonstração" }],
    alerts: { photo_unlock: true, photo_fail: true, tamper: true },
    pairing: null,
    last_error: null,
  };

  /** A drawing in place of the photo: a silhouette for the webcam, empty windows for the screen. */
  async function shot(name) {
    const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 });
    const g = canvas.getContext("2d");
    const fill = (color, draw) => {
      g.fillStyle = color;
      g.beginPath();
      draw();
      g.fill();
    };
    fill("#243044", () => g.rect(0, 0, 640, 360));
    if (name.endsWith("-cam.jpg")) {
      fill("#64748b", () => g.arc(320, 150, 62, 0, 7));
      fill("#64748b", () => g.ellipse(320, 350, 130, 120, 0, 0, 7));
    } else {
      fill("#475569", () => g.rect(60, 50, 340, 220));
      fill("#64748b", () => g.rect(260, 130, 320, 190));
    }
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob.arrayBuffer();
  }

  const handlers = {
    list_events: ({ offset, limit }) => events.slice(offset, offset + limit),
    get_shot: ({ name }) => shot(name),
    telegram_status: () => telegram,
  };
  window.__TAURI_INTERNALS__ = {
    invoke: async (command, args) => (handlers[command] ? handlers[command](args) : { ...status }),
    transformCallback: () => 0,
  };
})();
