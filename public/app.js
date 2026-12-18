/* =========================================================
   THE SABÃO AWARDS — dados
   ========================================================= */
const CATEGORIES = [
  { id: "melhor-smp", name: "Melhor SMP", candidates: ["Kryptós SMP", "Somake SMP", "Realitas", "Sonaria"] },
  { id: "melhor-projeto", name: "Melhor Projeto", candidates: ["Projeto L.U.T.U.M", "Realitas", "Draven Silêncio"] },
  { id: "melhor-rpg", name: "Melhor RPG", candidates: ["Hexatombe", "Toques Pt.2", "Apresto", "RPG do Dino", "A Última Viagem", "Aurora Escarlate (RPG do Clollbit)"] },
  { id: "melhor-valorant", name: "Melhor Jogador de Valorant", candidates: ["Pedropiccoli", "Tikas", "Dino", "Games"] },
  { id: "melhor-personagem", name: "Melhor Personagem", candidates: [
      "Dino", "Yuri Kalashinikov", "Jonhy", "Carinha da Planta (esquecemos o nome)",
      "Trambiqueiro", "Francês", "Velho", "Valdomiro",
      "César (RPG do Dino)", "Gael (RPG do Dino)", "Insex to (Hexatombe)", "Greta (Hexatombe)", "Ana (Apresto)", "Arthur Valensça (Apresto)"
    ].map(fixNames) },
  { id: "melhor-meme", name: "Melhor Meme", candidates: ["Lá Esmeralda", "A B Ta Liberada", "Flahcismo", "Nada Fiote", "Papaleta", "Tripaloski", "Insex to"] },
  { id: "melhor-adicao", name: "Melhor Adição ao Sabão", candidates: ["Flah", "Rugalzord", "Russi", "Raziel"] },
  { id: "mais-faltou", name: "Pessoa que Mais Faltou Sessões", candidates: ["Gal", "Lua"] },
  { id: "melhor-mestre", name: "Melhor Mestre", candidates: ["Dino", "Draven", "Pedro Piccoli"] },
  { id: "maior-cavaleiro", name: "Maior Cavaleiro do Apocalipse", candidates: ["Clollbit", "Soh", "Lua"] },
  { id: "mais-adiada", name: "Coisa que Mais Foi Adiada", candidates: ["Hexatombe", "RPG do Dino", "Apresto"] },
  { id: "ideia-mais-foda", name: "Ideia Mais Foda", candidates: ["Projeto L.U.T.U.M", "Realitas"] },
  { id: "jogo-mais-jogado", name: "Jogo Mais Jogado", candidates: ["Minecraft", "Valorant", "Larps Momentâneos (ex. Repo e Peak)"] },
  { id: "melhor-video", name: "Melhor Vídeo Raziel", candidates: ["Vazio do Minecraft", "Tenébris", "Cicada", "Backrooms", "Lobotomy", "Omori", "Limbus", "W.D Gaster", "Vazio do Minecraft (2)", "Hora de Aventura"] },
  { id: "melhor-interpretacao", name: "Melhor Interpretação", candidates: ["Draven", "Dino", "Piccoli", "Raziel", "Games", "Gal (Francisco only)"] },
];

// remove espaços estranhos em "Insex to" -> "Insexto"
function fixNames(arr) {
  return arr.map((n) => n.replace("Insex to", "Insexto"));
}

const MAIN_EVENT = {
  id: "maior-acontecimento",
  name: "Maior Acontecimento do Sabão",
  candidates: [
    "Expulsão do Clollbit",
    "Guerra Draven e Pedro",
    "Briga Pedro e Soh",
  ],
};

const ALL_CATEGORIES = [...CATEGORIES, MAIN_EVENT];

/* =========================================================
   Estado do votante (localStorage)
   ========================================================= */
const VOTER_KEY = "sabao_voter_id";
const LOCAL_VOTES_KEY = "sabao_local_votes";
const ADMIN_PASS_KEY = "sabao_admin_pass";

function getVoterId() {
  let id = localStorage.getItem(VOTER_KEY);
  if (!id) {
    id = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(VOTER_KEY, id);
  }
  return id;
}

function getLocalVotes() {
  try { return JSON.parse(localStorage.getItem(LOCAL_VOTES_KEY) || "{}"); }
  catch { return {}; }
}
function setLocalVote(catId, candidate) {
  const v = getLocalVotes();
  v[catId] = candidate;
  localStorage.setItem(LOCAL_VOTES_KEY, JSON.stringify(v));
}

/* =========================================================
   API com fallback local
   ========================================================= */
const API = {
  async sendVote(category, candidate) {
    const voterId = getVoterId();
    setLocalVote(category, candidate);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voterId, category, candidate }),
      });
      if (!res.ok) throw new Error("fail");
    } catch {
      // fallback: voto só local
    }
  },

  async getVotes(pass) {
    // sempre combina servidor + local (para funcionar em dev)
    let serverVotes = {};
    try {
      const res = await fetch(`/api/votes?pass=${encodeURIComponent(pass)}`);
      if (res.ok) {
        const data = await res.json();
        serverVotes = data.votes || {};
      } else if (res.status === 401) {
        throw new Error("unauthorized");
      }
    } catch (e) {
      if (e.message === "unauthorized") throw e;
    }
    // fallback local (dev)
    const local = getLocalVotes();
    if (Object.keys(local).length > 0) {
      const vid = getVoterId();
      serverVotes[vid] = { ...(serverVotes[vid] || {}), ...local };
    }
    return serverVotes;
  },

  async resetVotes(pass) {
    const res = await fetch(`/api/votes?pass=${encodeURIComponent(pass)}`, { method: "DELETE" });
    if (!res.ok) throw new Error("fail");
    localStorage.removeItem(LOCAL_VOTES_KEY);
    localStorage.removeItem(VOTER_KEY);
  },
};

/* =========================================================
   Render
   ========================================================= */
function renderCategories() {
  const container = document.getElementById("categories");
  const mainContainer = document.getElementById("mainEvent");
  const localVotes = getLocalVotes();

  container.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const card = document.createElement("div");
    card.className = "cat-card";
    card.innerHTML = `<h3>${cat.name}</h3>`;
    const list = document.createElement("div");
    list.className = "candidates";

    cat.candidates.forEach((cand) => {
      const label = document.createElement("label");
      label.className = "candidate" + (localVotes[cat.id] === cand ? " selected" : "");
      label.innerHTML = `<span class="dot"></span><span>${cand}</span>`;
      label.addEventListener("click", () => selectCandidate(cat, cand, list));
      list.appendChild(label);
    });

    card.appendChild(list);
    container.appendChild(card);
  });

  // Main event
  mainContainer.innerHTML = "";
  MAIN_EVENT.candidates.forEach((cand) => {
    const label = document.createElement("label");
    label.className = "candidate" + (localVotes[MAIN_EVENT.id] === cand ? " selected" : "");
    label.innerHTML = `<span class="dot"></span><span>${cand}</span>`;
    label.addEventListener("click", () => selectCandidate(MAIN_EVENT, cand, mainContainer));
    mainContainer.appendChild(label);
  });

  updateProgress();
}

function selectCandidate(cat, cand, listEl) {
  // desmarca irmãos
  [...listEl.children].forEach((el) => el.classList.remove("selected"));
  const target = [...listEl.children].find((el) => el.textContent.trim() === cand);
  if (target) target.classList.add("selected");

  API.sendVote(cat.id, cand).then(() => {
    updateProgress();
    showToast(`Voto registrado em "${cat.name}"`);
  });
}

function updateProgress() {
  const localVotes = getLocalVotes();
  const total = ALL_CATEGORIES.length;
  const done = ALL_CATEGORIES.filter((c) => localVotes[c.id]).length;
  document.getElementById("progressText").textContent =
    `${done} de ${total} categorias votadas`;
}

/* =========================================================
   Toast
   ========================================================= */
let toastTimer;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 1800);
}

/* =========================================================
   Admin
   ========================================================= */
let adminPass = null;

const adminModal = document.getElementById("adminModal");
const adminLogin = document.getElementById("adminLogin");
const adminPanel = document.getElementById("adminPanel");
const adminError = document.getElementById("adminError");
const resultsEl = document.getElementById("results");

document.getElementById("openAdmin").addEventListener("click", () => {
  adminModal.classList.remove("hidden");
  adminError.classList.add("hidden");
  if (adminPass) {
    loadResults();
  } else {
    adminLogin.classList.remove("hidden");
    adminPanel.classList.add("hidden");
  }
});

document.getElementById("closeAdmin").addEventListener("click", () => {
  adminModal.classList.add("hidden");
});

document.getElementById("adminEnter").addEventListener("click", async () => {
  const pass = document.getElementById("adminPass").value;
  try {
    await API.getVotes(pass);
    adminPass = pass;
    adminLogin.classList.add("hidden");
    adminPanel.classList.remove("hidden");
    loadResults();
  } catch {
    adminError.classList.remove("hidden");
  }
});

document.getElementById("refreshResults").addEventListener("click", loadResults);

document.getElementById("resetVotes").addEventListener("click", async () => {
  if (!confirm("Zerar TODOS os votos? Essa ação não pode ser desfeita.")) return;
  try {
    await API.resetVotes(adminPass);
    showToast("Votação zerada");
    loadResults();
    renderCategories();
  } catch {
    showToast("Erro ao zerar");
  }
});

async function loadResults() {
  resultsEl.innerHTML = "<p class='muted'>Carregando...</p>";
  try {
    const votes = await API.getVotes(adminPass);
    const counts = computeCounts(votes);
    renderResults(counts);
  } catch {
    resultsEl.innerHTML = "<p class='error'>Erro ao carregar resultados.</p>";
  }
}

function computeCounts(votes) {
  // { [catId]: { [candidate]: count } }
  const counts = {};
  ALL_CATEGORIES.forEach((c) => {
    counts[c.id] = {};
    c.candidates.forEach((cand) => (counts[c.id][cand] = 0));
  });
  Object.values(votes).forEach((voter) => {
    Object.entries(voter).forEach(([catId, cand]) => {
      if (counts[catId] && cand in counts[catId]) {
        counts[catId][cand]++;
      }
    });
  });
  return counts;
}

function renderResults(counts) {
  resultsEl.innerHTML = "";
  ALL_CATEGORIES.forEach((cat) => {
    const catCounts = counts[cat.id];
    const total = Object.values(catCounts).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...sorted.map(([, n]) => n));
    const winnerName = sorted[0]?.[1] > 0 ? sorted[0][0] : null;

    const box = document.createElement("div");
    box.className = "result-cat";
    box.innerHTML = `<h3>${cat.name} <span class="muted">(${total} votos)</span></h3>`;

    sorted.forEach(([name, n]) => {
      const pct = total ? Math.round((n / total) * 100) : 0;
      const row = document.createElement("div");
      row.className = "result-row" + (name === winnerName && n > 0 ? " winner" : "");
      row.innerHTML = `
        <span class="name">${name}</span>
        <span class="bar"><span style="width:${(n / max) * 100}%"></span></span>
        <span class="count">${n} · ${pct}%</span>
      `;
      box.appendChild(row);
    });

    resultsEl.appendChild(box);
  });
}

/* =========================================================
   Init
   ========================================================= */
renderCategories();
