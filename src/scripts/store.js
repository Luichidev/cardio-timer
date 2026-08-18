// Client-side store for exercises and auth (localStorage based).
const EX_KEY = "cardio.exercises.v1"
const AUTH_KEY = "cardio.auth.v1"

// Canary admin credentials (as requested)
export const ADMIN_USER = "admin"
export const ADMIN_PASS = "Te$ter11"

export function login(user, pass) {
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    localStorage.setItem(AUTH_KEY, "1")
    return true
  }
  return false
}

export function logout() {
  localStorage.removeItem(AUTH_KEY)
}

export function isLoggedIn() {
  return localStorage.getItem(AUTH_KEY) === "1"
}

export function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "/"
    return false
  }
  return true
}

export function getExercises() {
  try {
    const raw = localStorage.getItem(EX_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function saveExercises(list) {
  localStorage.setItem(EX_KEY, JSON.stringify(list))
}

export function addExercise(ex) {
  const list = getExercises()
  const item = {
    id: crypto.randomUUID(),
    title: ex.title,
    time: ex.time,
    timeRest: ex.timeRest,
    timeStart: ex.timeStart,
    music: ex.music || "",
    createdAt: Date.now(),
  }
  list.push(item)
  saveExercises(list)
  return item
}

export function updateExercise(id, patch) {
  const list = getExercises()
  const idx = list.findIndex((e) => e.id === id)
  if (idx === -1) return
  list[idx] = { ...list[idx], ...patch }
  saveExercises(list)
}

export function deleteExercise(id) {
  saveExercises(getExercises().filter((e) => e.id !== id))
}

export function moveExercise(id, dir) {
  const list = getExercises()
  const idx = list.findIndex((e) => e.id === id)
  if (idx === -1) return
  const swap = idx + dir
  if (swap < 0 || swap >= list.length) return
  ;[list[idx], list[swap]] = [list[swap], list[idx]]
  saveExercises(list)
}

// --- Music helpers ---
// Parse a YouTube or Spotify link/id into an embeddable URL.
export function parseMusic(input) {
  if (!input) return null
  const s = input.trim()

  // YouTube
  let m =
    s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/) ||
    s.match(/^([A-Za-z0-9_-]{11})$/)
  if (m && s.toLowerCase().includes("you")) {
    return { type: "youtube", id: m[1], embed: `https://www.youtube.com/embed/${m[1]}?autoplay=1` }
  }
  if (m && !s.includes("spotify") && !s.includes("http")) {
    // bare 11-char id -> assume youtube
    return { type: "youtube", id: m[1], embed: `https://www.youtube.com/embed/${m[1]}?autoplay=1` }
  }

  // Spotify (track / playlist / album)
  const sp = s.match(/spotify\.com\/(track|playlist|album)\/([A-Za-z0-9]+)/)
  if (sp) {
    return {
      type: "spotify",
      kind: sp[1],
      id: sp[2],
      embed: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}`,
    }
  }
  const spUri = s.match(/spotify:(track|playlist|album):([A-Za-z0-9]+)/)
  if (spUri) {
    return {
      type: "spotify",
      kind: spUri[1],
      id: spUri[2],
      embed: `https://open.spotify.com/embed/${spUri[1]}/${spUri[2]}`,
    }
  }

  return null
}

export function fmt(sec) {
  sec = Math.max(0, Math.round(sec))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (m > 0) return `${m}:${String(s).padStart(2, "0")}`
  return String(s)
}
