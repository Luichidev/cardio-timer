import { createClient } from "@supabase/supabase-js"

let client

export function getSupabase() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL
  const key =
    import.meta.env.PUBLIC_SUPABASE_KEY ||
    import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error("Configura PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_KEY en .env.local.")
  }

  let projectUrl
  try {
    projectUrl = new URL(url)
  } catch {
    throw new Error("PUBLIC_SUPABASE_URL debe ser una URL válida del proyecto Supabase.")
  }
  if (projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash) {
    throw new Error("PUBLIC_SUPABASE_URL debe ser la URL raíz, sin /rest/v1 ni /auth/v1.")
  }

  if (!client) {
    client = createClient(projectUrl.origin, key)
  }

  return client
}
