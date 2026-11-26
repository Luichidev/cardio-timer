// Client-side store for exercises and auth (localStorage based).
const EX_KEY = "cardio.exercises.v1"
const ROUTINES_KEY = "cardio.routines.v1"
const AUTH_KEY = "cardio.auth.v1"

// Canary admin credentials (as requested)
export const ADMIN_USER = "admin"
export const ADMIN_PASS = "Te$ter11"

export function login(user, pass) {
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    localStorage.setItem(AUTH_KEY, user)
    return true
  }
  return false
}

export function logout() {
  localStorage.removeItem(AUTH_KEY)
}

export function isLoggedIn() {
  const user = localStorage.getItem(AUTH_KEY)
  return user === "1" || user === ADMIN_USER
}

export function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "/"
    return false
  }
  return true
}

function getCurrentUser() {
  const user = localStorage.getItem(AUTH_KEY)
  return !user || user === "1" ? ADMIN_USER : user
}

function getAllRoutines() {
  try {
    const raw = localStorage.getItem(ROUTINES_KEY)
    if (raw) {
      const routines = JSON.parse(raw)
      return Array.isArray(routines) ? routines : []
    }

    const exercises = JSON.parse(localStorage.getItem(EX_KEY) || "[]")
    const legacyExercises = Array.isArray(exercises) ? exercises : []
    const routines = legacyExercises.length
      ? [{
          id: crypto.randomUUID(),
          userId: ADMIN_USER,
          name: "Mi rutina",
          exercises: legacyExercises,
          createdAt: Date.now(),
        }]
      : []
    if (routines.length) localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines))
    return routines
  } catch {
    return []
  }
}

function saveAllRoutines(routines) {
  localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines))
}

function getSelectedRoutineKey() {
  return `cardio.selectedRoutine.v1:${getCurrentUser()}`
}

export function getRoutines() {
  return getAllRoutines().filter((routine) => routine.userId === getCurrentUser())
}

export function getCurrentRoutine() {
  const routines = getRoutines()
  const selectedId = localStorage.getItem(getSelectedRoutineKey())
  const selected = routines.find((routine) => routine.id === selectedId)
  if (selected) return selected
  if (!routines.length) return createRoutine("Mi rutina")
  localStorage.setItem(getSelectedRoutineKey(), routines[0].id)
  return routines[0]
}

export function createRoutine(name) {
  const routines = getAllRoutines()
  const routine = {
    id: crypto.randomUUID(),
    userId: getCurrentUser(),
    name: name.trim(),
    exercises: [],
    createdAt: Date.now(),
  }
  routines.push(routine)
  saveAllRoutines(routines)
  localStorage.setItem(getSelectedRoutineKey(), routine.id)
  return routine
}

export function selectRoutine(id) {
  const routine = getRoutines().find((item) => item.id === id)
  if (!routine) return false
  localStorage.setItem(getSelectedRoutineKey(), routine.id)
  return true
}

export function updateRoutine(id, name) {
  const normalizedName = name.trim()
  if (!normalizedName) return false
  const routines = getAllRoutines()
  const index = routines.findIndex(
    (routine) => routine.id === id && routine.userId === getCurrentUser(),
  )
  if (index === -1) return false
  routines[index] = { ...routines[index], name: normalizedName }
  saveAllRoutines(routines)
  return true
}

export function deleteRoutine(id) {
  const routines = getRoutines()
  if (routines.length <= 1 || !routines.some((routine) => routine.id === id)) return false
  saveAllRoutines(getAllRoutines().filter((routine) => routine.id !== id))
  if (localStorage.getItem(getSelectedRoutineKey()) === id) {
    const nextRoutine = routines.find((routine) => routine.id !== id)
    localStorage.setItem(getSelectedRoutineKey(), nextRoutine.id)
  }
  return true
}

export function getExercises() {
  return getCurrentRoutine().exercises
}

function saveExercises(list) {
  const routine = getCurrentRoutine()
  const routines = getAllRoutines()
  const index = routines.findIndex((item) => item.id === routine.id)
  routines[index] = { ...routine, exercises: list }
  saveAllRoutines(routines)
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
