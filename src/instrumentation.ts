// Se ejecuta una vez al iniciar el servidor de Next.js.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.TAREAS_PROGRAMADAS === "false") return;
  const { iniciarTareasProgramadas } = await import("@/lib/tareas-programadas");
  iniciarTareasProgramadas();
}
