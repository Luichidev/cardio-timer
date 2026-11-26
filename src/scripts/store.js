import { getSupabase } from "./supabase.js"

function throwOnError(error) {
  if (error) throw error
}

export async function signIn(email, password) {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password })
  throwOnError(error)
  let profile
  try {
    profile = await getCurrentProfile()
  } catch (profileError) {
    try {
      await signOut()
    } catch (signOutError) {
      const detail = signOutError instanceof Error ? signOutError.message : "Error desconocido."
      throw new Error(`No se pudo cargar el perfil y tampoco cerrar la sesión: ${detail}`)
    }
    throw profileError
  }
  if (!profile.is_active) {
    await signOut()
    throw new Error("Esta cuenta está desactivada. Contacta con el administrador.")
  }
  return data
}

export async function signUp(email, password, invitationCode = "") {
  const options = invitationCode.trim()
    ? { data: { invitation_code: invitationCode.trim().toUpperCase() } }
    : {}
  const { data, error } = await getSupabase().auth.signUp({ email, password, options })
  throwOnError(error)
  return data
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut()
  throwOnError(error)
}

export async function getCurrentUser() {
  const { data, error } = await getSupabase().auth.getSession()
  throwOnError(error)
  return data.session?.user || null
}

export async function getCurrentProfile() {
  const { data: sessionData, error: sessionError } = await getSupabase().auth.getSession()
  throwOnError(sessionError)
  if (!sessionData.session) throw new Error("Inicia sesión para consultar tu perfil.")
  const { data, error } = await getSupabase()
    .from("profiles")
    .select("user_id, email, role, is_active, created_at")
    .eq("user_id", sessionData.session.user.id)
    .single()
  throwOnError(error)
  return data
}

export async function requestPasswordReset(email) {
  const redirectTo = `${window.location.origin}/reset-password/`
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo })
  throwOnError(error)
}

export async function updatePassword(password) {
  const { error } = await getSupabase().auth.updateUser({ password })
  throwOnError(error)
}

export async function getSignupRequiresInvitation() {
  const { data, error } = await getSupabase().rpc("signup_requires_invitation")
  throwOnError(error)
  return data
}

export async function listUsers() {
  const { data, error } = await getSupabase()
    .from("profiles")
    .select("user_id, email, role, is_active, created_at")
    .order("created_at", { ascending: true })
  throwOnError(error)
  return data
}

export async function setUserActive(userId, active) {
  const { error } = await getSupabase().rpc("set_user_active", {
    p_user_id: userId,
    p_is_active: active,
  })
  throwOnError(error)
}

export async function getInvitations() {
  const { data, error } = await getSupabase()
    .from("invitations")
    .select("id, created_at, expires_at, used_at, revoked_at")
    .order("created_at", { ascending: false })
  throwOnError(error)
  return data
}

export async function createInvitation() {
  const random = crypto.getRandomValues(new Uint8Array(16))
  const code = Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code))
  const codeHash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await getSupabase().rpc("create_invitation", {
    p_code_hash: codeHash,
    p_expires_at: expiresAt,
  })
  throwOnError(error)
  return { id: data, code, expiresAt }
}

export async function revokeInvitation(invitationId) {
  const { error } = await getSupabase().rpc("revoke_invitation", {
    p_invitation_id: invitationId,
  })
  throwOnError(error)
}

export async function setInvitationRequirement(required) {
  const { error } = await getSupabase().rpc("set_signup_invitation_requirement", {
    p_required: required,
  })
  throwOnError(error)
}

async function selectedRoutineKey() {
  const { data, error } = await getSupabase().auth.getSession()
  throwOnError(error)
  if (!data.session) throw new Error("Inicia sesión para consultar tus rutinas.")
  return `cardio.selectedRoutine.v1:${data.session.user.id}`
}

export async function getRoutines() {
  const { data, error } = await getSupabase()
    .from("routines")
    .select("id, name, created_at")
    .order("created_at", { ascending: true })
  throwOnError(error)
  return data.map((routine) => ({ ...routine, createdAt: routine.created_at }))
}

export function getLocalRoutinesForImport() {
  const savedRoutines = localStorage.getItem("cardio.routines.v1")
  if (savedRoutines) {
    const routines = JSON.parse(savedRoutines)
    if (!Array.isArray(routines)) throw new Error("Los datos locales de rutinas tienen un formato inválido.")
    return routines
      .filter((routine) => routine && typeof routine.name === "string" && Array.isArray(routine.exercises))
      .map((routine) => ({
        id: routine.id,
        name: routine.name,
        exercises: routine.exercises,
      }))
  }

  const savedExercises = localStorage.getItem("cardio.exercises.v1")
  if (!savedExercises) return []
  const exercises = JSON.parse(savedExercises)
  if (!Array.isArray(exercises)) throw new Error("Los datos locales de ejercicios tienen un formato inválido.")
  return exercises.length ? [{ id: "legacy", name: "Mi rutina", exercises }] : []
}

export async function importLocalRoutines() {
  const localRoutines = getLocalRoutinesForImport()
  if (!localRoutines.length) throw new Error("No hay rutinas locales para importar.")
  if ((await getRoutines()).length) {
    throw new Error("Solo se pueden importar datos cuando la cuenta todavía no tiene rutinas.")
  }

  const client = getSupabase()
  const imported = []
  try {
    for (const routine of localRoutines) {
      const { data: savedRoutine, error: routineError } = await client
        .from("routines")
        .insert({ name: routine.name.trim() || "Mi rutina" })
        .select("id")
        .single()
      throwOnError(routineError)
      imported.push({ localId: routine.id, id: savedRoutine.id })

      if (routine.exercises.length) {
        const exercises = routine.exercises.map((exercise, position) => ({
          routine_id: savedRoutine.id,
          title: exercise.title,
          work_seconds: Number(exercise.time),
          rest_seconds: Number(exercise.timeRest),
          start_seconds: Number(exercise.timeStart),
          music: exercise.music || "",
          position,
        }))
        const { error } = await client.from("exercises").insert(exercises)
        throwOnError(error)
      }
    }
  } catch (error) {
    if (imported.length) {
      const { error: rollbackError } = await client
        .from("routines")
        .delete()
        .in("id", imported.map((routine) => routine.id))
      if (rollbackError) {
        throw new Error(
          `${error instanceof Error ? error.message : "Falló la importación."} No se pudieron deshacer todos los cambios parciales: ${rollbackError.message}`,
        )
      }
    }
    throw error
  }

  const oldSelectedId = localStorage.getItem("cardio.selectedRoutine.v1:admin")
  const selectedRoutine = imported.find((routine) => routine.localId === oldSelectedId) || imported[0]
  localStorage.setItem(await selectedRoutineKey(), selectedRoutine.id)
  return imported.length
}

export async function getCurrentRoutine(createIfMissing = true) {
  const routines = await getRoutines()
  const key = await selectedRoutineKey()
  const selectedId = localStorage.getItem(key)
  const selected = routines.find((routine) => routine.id === selectedId)
  if (selected) return selected
  if (!routines.length) return createIfMissing ? createRoutine("Mi rutina") : null
  localStorage.setItem(key, routines[0].id)
  return routines[0]
}

export async function createRoutine(name) {
  const normalizedName = name.trim()
  if (!normalizedName) throw new Error("El nombre de la rutina no puede estar vacío.")
  const { data, error } = await getSupabase()
    .from("routines")
    .insert({ name: normalizedName })
    .select("id, name, created_at")
    .single()
  throwOnError(error)
  localStorage.setItem(await selectedRoutineKey(), data.id)
  return { ...data, createdAt: data.created_at }
}

export async function selectRoutine(id) {
  const routines = await getRoutines()
  if (!routines.some((routine) => routine.id === id)) return false
  localStorage.setItem(await selectedRoutineKey(), id)
  return true
}

export async function updateRoutine(id, name) {
  const normalizedName = name.trim()
  if (!normalizedName) return false
  const { data, error } = await getSupabase()
    .from("routines")
    .update({ name: normalizedName })
    .eq("id", id)
    .select("id")
    .maybeSingle()
  throwOnError(error)
  return Boolean(data)
}

export async function deleteRoutine(id) {
  const routines = await getRoutines()
  if (routines.length <= 1 || !routines.some((routine) => routine.id === id)) return false
  const { data, error } = await getSupabase()
    .from("routines")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle()
  throwOnError(error)
  if (!data) return false

  const key = await selectedRoutineKey()
  if (localStorage.getItem(key) === id) {
    localStorage.setItem(key, routines.find((routine) => routine.id !== id).id)
  }
  return true
}

function mapExercise(row) {
  return {
    id: row.id,
    title: row.title,
    time: row.work_seconds,
    timeRest: row.rest_seconds,
    timeStart: row.start_seconds,
    music: row.music || "",
    createdAt: row.created_at,
  }
}

export async function getExercises(routineId) {
  const id = routineId || (await getCurrentRoutine()).id
  const { data, error } = await getSupabase()
    .from("exercises")
    .select("id, title, work_seconds, rest_seconds, start_seconds, music, created_at, position")
    .eq("routine_id", id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
  throwOnError(error)
  return data.map(mapExercise)
}

export async function addExercise(exercise, routineId) {
  const id = routineId || (await getCurrentRoutine()).id
  const existing = await getExercises(id)
  const { data, error } = await getSupabase()
    .from("exercises")
    .insert({
      routine_id: id,
      title: exercise.title,
      work_seconds: exercise.time,
      rest_seconds: exercise.timeRest,
      start_seconds: exercise.timeStart,
      music: exercise.music || "",
      position: existing.length,
    })
    .select("id, title, work_seconds, rest_seconds, start_seconds, music, created_at, position")
    .single()
  throwOnError(error)
  return mapExercise(data)
}

export async function updateExercise(id, patch) {
  const changes = {}
  if (patch.title !== undefined) changes.title = patch.title
  if (patch.time !== undefined) changes.work_seconds = patch.time
  if (patch.timeRest !== undefined) changes.rest_seconds = patch.timeRest
  if (patch.timeStart !== undefined) changes.start_seconds = patch.timeStart
  if (patch.music !== undefined) changes.music = patch.music
  const { error } = await getSupabase().from("exercises").update(changes).eq("id", id)
  throwOnError(error)
}

export async function deleteExercise(id) {
  const { error } = await getSupabase().from("exercises").delete().eq("id", id)
  throwOnError(error)
}

export async function moveExercise(id, dir, routineId) {
  const exercises = await getExercises(routineId)
  const index = exercises.findIndex((exercise) => exercise.id === id)
  const swap = index + dir
  if (index === -1 || swap < 0 || swap >= exercises.length) return
  const client = getSupabase()
  const { error: firstError } = await client
    .from("exercises")
    .update({ position: swap })
    .eq("id", exercises[index].id)
  throwOnError(firstError)
  const { error: secondError } = await client
    .from("exercises")
    .update({ position: index })
    .eq("id", exercises[swap].id)
  throwOnError(secondError)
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
