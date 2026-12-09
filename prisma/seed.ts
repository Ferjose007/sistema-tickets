// Datos de prueba (sección 7): 1 jefe de TI, 2 técnicos N1, 1 técnico N2, 8 docentes,
// categorías, catálogo, SLA y 30 tickets en estados variados.
// Todos los usuarios de prueba usan la contraseña CONTRASENA_DEMO (ver README).

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import type { EstadoTicket, Impacto, Urgencia } from "../src/generated/prisma/enums";
import { calcularPrioridad } from "../src/lib/negocio/prioridad";
import { calcularVencimientos, SLA_INICIALES } from "../src/lib/negocio/sla";
import { formatearCodigo } from "../src/lib/negocio/codigo";
import { sumarMinutosHabiles } from "../src/lib/negocio/horario";

const CONTRASENA_DEMO = "Demo2026!";
const DOMINIO = "euroamerican.test";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./prisma/dev.db" }),
});

// Generador pseudoaleatorio con semilla fija, para que el seed sea siempre igual
let semilla = 20261208;
function azar() {
  semilla = (semilla * 1103515245 + 12345) % 2 ** 31;
  return semilla / 2 ** 31;
}
const elegir = <T,>(lista: T[]) => lista[Math.floor(azar() * lista.length)];

async function main() {
  console.log("Limpiando datos anteriores…");
  await db.notificacion.deleteMany();
  await db.historialTicket.deleteMany();
  await db.comentario.deleteMany();
  await db.adjunto.deleteMany();
  await db.ticket.deleteMany();
  await db.problema.deleteMany();
  await db.articuloConocimiento.deleteMany();
  await db.servicioCatalogo.deleteMany();
  await db.categoria.deleteMany();
  await db.sLA.deleteMany();
  await db.correlativoTicket.deleteMany();
  await db.usuario.deleteMany();

  // ---------- Usuarios ----------
  const passwordHash = await bcrypt.hash(CONTRASENA_DEMO, 10);
  const u = (nombre: string, usuario: string, rol: "DOCENTE" | "TECNICO_N1" | "TECNICO_N2" | "JEFE_TI", nivel?: "EARLY_YEARS" | "PRIMARIA" | "SECUNDARIA" | "IB") =>
    db.usuario.create({ data: { nombre, email: `${usuario}@${DOMINIO}`, passwordHash, rol, nivel } });

  const jefe = await u("Carlos Mendoza", "jefe.ti", "JEFE_TI");
  const n1a = await u("Lucía Ramírez", "tecnico1", "TECNICO_N1");
  const n1b = await u("Diego Torres", "tecnico2", "TECNICO_N1");
  const n2 = await u("Andrea Salazar", "soporte.n2", "TECNICO_N2");
  const docentes = await Promise.all([
    u("María Quispe", "docente1", "DOCENTE", "EARLY_YEARS"),
    u("Jorge Huamán", "docente2", "DOCENTE", "EARLY_YEARS"),
    u("Rosa Flores", "docente3", "DOCENTE", "PRIMARIA"),
    u("Luis Chávez", "docente4", "DOCENTE", "PRIMARIA"),
    u("Ana Vargas", "docente5", "DOCENTE", "SECUNDARIA"),
    u("Pedro Rojas", "docente6", "DOCENTE", "SECUNDARIA"),
    u("Claire Dubois", "docente7", "DOCENTE", "IB"),
    u("John Smith", "docente8", "DOCENTE", "IB"),
  ]);
  const tecnicos = [n1a, n1b];

  // ---------- SLA ----------
  for (const s of SLA_INICIALES) await db.sLA.create({ data: s });

  // ---------- Categorías (5.4) ----------
  const cat: Record<string, { id: string }> = {};
  const categorias: [string, string][] = [
    ["Hardware de aula", "Proyector, pizarra digital, parlantes, PC del aula"],
    ["Red e internet", "Wi-Fi, cableado, sin conexión"],
    ["Plataformas", "Aula virtual, plataformas del IB, sistema de notas"],
    ["Cuentas y accesos", "Correo institucional, contraseñas, permisos"],
    ["Software", "Instalación, licencias, errores de programas"],
    ["Laboratorio de cómputo", "Equipos y reservas del laboratorio"],
    ["Otros", "Pedidos que no encajan en otra categoría"],
  ];
  for (const [nombre, descripcion] of categorias) {
    cat[nombre] = await db.categoria.create({ data: { nombre, descripcion } });
  }

  // ---------- Catálogo de servicios (5.5) ----------
  const servicios: [string, string, string][] = [
    ["Instalar software", "Instalación de un programa en la PC del aula o en tu laptop", "Software"],
    ["Crear cuenta o correo", "Alta de una cuenta o correo institucional", "Cuentas y accesos"],
    ["Restablecer contraseña", "Cambio de la contraseña de tu correo o plataforma", "Cuentas y accesos"],
    ["Reservar laboratorio de cómputo", "Reserva del laboratorio para una clase", "Laboratorio de cómputo"],
    ["Préstamo de equipos", "Laptop o proyector portátil", "Hardware de aula"],
    ["Apoyo en evento o clase especial", "Soporte técnico presencial para un evento", "Otros"],
  ];
  const serv: Record<string, { id: string; categoriaId: string }> = {};
  for (const [nombre, descripcion, c] of servicios) {
    serv[nombre] = await db.servicioCatalogo.create({ data: { nombre, descripcion, categoriaId: cat[c].id } });
  }

  // ---------- Base de conocimiento ----------
  const articulos: [string, string, string][] = [
    ["El proyector no muestra imagen", "1. Verifica que el cable HDMI esté bien conectado.\n2. Presiona Windows + P y elige «Duplicar».\n3. Si sigue sin imagen, reporta un ticket indicando el aula.", "Hardware de aula"],
    ["No puedo entrar al aula virtual", "1. Comprueba que usas tu correo institucional.\n2. Usa «Olvidé mi contraseña».\n3. Si la cuenta está bloqueada, solicita «Restablecer contraseña» en el catálogo.", "Plataformas"],
    ["El Wi-Fi del aula está lento", "1. Desconéctate y vuelve a conectarte a la red docente.\n2. Verifica si otros equipos del aula tienen el mismo problema.\n3. Si afecta a todo el piso, reporta un incidente con urgencia alta.", "Red e internet"],
    ["La impresora no imprime o deja hojas en blanco", "1. Revisa que la impresora esté encendida y sin luces de error.\n2. Abre la bandeja y retira papel atascado con cuidado.\n3. En la PC, cancela los trabajos pendientes en «Impresoras y escáneres».\n4. Si imprime hojas en blanco, puede faltar tóner: reporta un incidente.", "Hardware de aula"],
    ["El audio del aula no se escucha", "1. Comprueba que los parlantes estén encendidos y con volumen.\n2. En Windows, haz clic en el ícono de sonido y elige los parlantes del aula como salida.\n3. Si usas HDMI, el sonido puede salir por el proyector: cambia la salida.", "Hardware de aula"],
    ["Olvidé la contraseña de mi correo institucional", "1. Entra a la página de inicio de sesión del correo y elige «¿Olvidaste tu contraseña?».\n2. Sigue los pasos con tu número de celular registrado.\n3. Si no tienes acceso al celular, pide «Restablecer contraseña» en el catálogo de servicios.", "Cuentas y accesos"],
    ["Cómo subir notas al sistema académico", "1. Ingresa con tu usuario docente.\n2. Ve a «Registro de notas» y elige el curso y la sección.\n3. Guarda cada cierto tiempo: la sesión se cierra tras 20 minutos sin actividad.\n4. Si el botón «Guardar» no responde, reporta un incidente con captura de pantalla.", "Plataformas"],
    ["La PC del aula está muy lenta", "1. Cierra los programas y pestañas que no uses.\n2. Reinicia la PC (no basta con apagar la pantalla).\n3. Evita guardar archivos grandes en el escritorio.\n4. Si sigue lenta después de reiniciar, reporta un incidente indicando el aula.", "Software"],
  ];
  for (const [titulo, contenido, c] of articulos) {
    await db.articuloConocimiento.create({
      data: { titulo, contenido, categoriaId: cat[c].id, autorId: n2.id, publicado: true, vistas: Math.floor(azar() * 50) },
    });
  }

  // ---------- Tickets ----------
  const incidentes: [string, string, string, Impacto, Urgencia][] = [
    ["Proyector no enciende", "El proyector del aula no enciende y tengo clase en 10 minutos.", "Hardware de aula", "MEDIO", "ALTA"],
    ["Sin internet en todo el pabellón B", "Ningún equipo del pabellón B tiene conexión.", "Red e internet", "ALTO", "ALTA"],
    ["Aula virtual caída", "El aula virtual no carga para ningún estudiante.", "Plataformas", "ALTO", "ALTA"],
    ["No puedo entrar a mi correo", "Me sale contraseña incorrecta en el correo institucional.", "Cuentas y accesos", "BAJO", "MEDIA"],
    ["Pizarra digital descalibrada", "El lápiz de la pizarra marca en otro lugar.", "Hardware de aula", "MEDIO", "MEDIA"],
    ["Parlantes sin sonido", "Los parlantes del aula no suenan con la PC.", "Hardware de aula", "MEDIO", "MEDIA"],
    ["Wi-Fi intermitente en el aula", "La conexión se corta cada pocos minutos.", "Red e internet", "MEDIO", "MEDIA"],
    ["Error en el sistema de notas", "No me deja guardar las notas del bimestre.", "Plataformas", "MEDIO", "ALTA"],
    ["PC del aula muy lenta", "La PC tarda varios minutos en abrir programas.", "Hardware de aula", "BAJO", "BAJA"],
    ["Plataforma del IB no carga", "No puedo subir las evaluaciones internas del IB.", "Plataformas", "MEDIO", "ALTA"],
    ["Licencia de Office vencida", "Office dice que la licencia expiró.", "Software", "BAJO", "MEDIA"],
    ["Laboratorio: 5 PCs no encienden", "En el laboratorio 2 hay cinco equipos que no prenden.", "Laboratorio de cómputo", "MEDIO", "MEDIA"],
    ["Impresora de sala de profesores atascada", "La impresora atasca el papel en cada impresión.", "Otros", "MEDIO", "BAJA"],
    ["No veo mis cursos en el aula virtual", "Mis cursos no aparecen desde ayer.", "Plataformas", "BAJO", "ALTA"],
    ["Cable de red dañado", "El cable de red del escritorio está roto.", "Red e internet", "BAJO", "BAJA"],
    ["Cámara para clase híbrida no funciona", "La cámara no es reconocida por la PC.", "Hardware de aula", "BAJO", "MEDIA"],
    ["Programa de geometría da error", "GeoGebra se cierra al abrirlo.", "Software", "BAJO", "BAJA"],
    ["Proyector con imagen amarilla", "La imagen del proyector se ve amarilla.", "Hardware de aula", "BAJO", "BAJA"],
    ["Acceso denegado a carpeta compartida", "No puedo abrir la carpeta de mi departamento.", "Cuentas y accesos", "BAJO", "MEDIA"],
    ["Wi-Fi no aparece en laptop", "Mi laptop no detecta la red docente.", "Red e internet", "BAJO", "MEDIA"],
    ["Pantalla azul en PC del aula", "La PC muestra pantalla azul al iniciar.", "Hardware de aula", "MEDIO", "ALTA"],
    ["Sistema de notas lento", "El sistema tarda mucho en cargar las listas.", "Plataformas", "ALTO", "BAJA"],
  ];
  const solicitudes: [string, string, Urgencia][] = [
    ["Instalar software", "Necesito instalar Audacity en la PC del aula 3B.", "BAJA"],
    ["Crear cuenta o correo", "Crear correo para el nuevo asistente de aula.", "MEDIA"],
    ["Restablecer contraseña", "Olvidé la contraseña de la plataforma del IB.", "MEDIA"],
    ["Reservar laboratorio de cómputo", "Reserva del laboratorio 1 el jueves a 3.ª hora.", "BAJA"],
    ["Préstamo de equipos", "Préstamo de proyector portátil para el patio.", "BAJA"],
    ["Apoyo en evento o clase especial", "Apoyo con sonido en la ceremonia del viernes.", "MEDIA"],
    ["Instalar software", "Instalar Scratch en el laboratorio 2.", "BAJA"],
    ["Préstamo de equipos", "Préstamo de una laptop para la feria de ciencias.", "BAJA"],
  ];

  const estados: EstadoTicket[] = [
    "NUEVO", "NUEVO", "NUEVO", "NUEVO", "ASIGNADO", "ASIGNADO", "ASIGNADO",
    "EN_PROCESO", "EN_PROCESO", "EN_PROCESO", "EN_PROCESO", "EN_ESPERA", "EN_ESPERA",
    "ESCALADO_N2", "ESCALADO_N2", "RESUELTO", "RESUELTO", "RESUELTO",
    "REABIERTO", "CERRADO", "CERRADO", "CERRADO", "CERRADO", "CERRADO", "CERRADO", "CERRADO", "CERRADO",
    "CANCELADO", "CANCELADO", "EN_PROCESO",
  ];

  const ahora = new Date();
  const slaPorPrioridad = Object.fromEntries(SLA_INICIALES.map((s) => [s.prioridad, s]));
  const aulas = ["Aula 1A", "Aula 2B", "Aula 3B", "Aula 4A", "Aula 5C", "Laboratorio 1", "Laboratorio 2", "Sala de profesores", "Auditorio", "Biblioteca"];

  const items = [
    ...incidentes.map(([titulo, descripcion, c, impacto, urgencia]) => ({ tipo: "INCIDENTE" as const, titulo, descripcion, categoriaId: cat[c].id, servicioId: undefined as string | undefined, impacto, urgencia })),
    ...solicitudes.map(([s, descripcion, urgencia]) => ({ tipo: "SOLICITUD" as const, titulo: s, descripcion, categoriaId: serv[s].categoriaId, servicioId: serv[s].id, impacto: "BAJO" as Impacto, urgencia })),
  ];

  // Códigos correlativos por año, en orden de creación
  const contador = new Map<number, number>();
  const siguienteCodigo = (fecha: Date) => {
    const a = Number(new Intl.DateTimeFormat("en", { timeZone: "America/Lima", year: "numeric" }).format(fecha));
    const n = (contador.get(a) ?? 0) + 1;
    contador.set(a, n);
    return formatearCodigo(a, n);
  };

  // ---------- Histórico: unos 120 tickets cerrados en los últimos 6 meses (para el panel de indicadores) ----------
  // La atención mejora mes a mes: menos tiempo de solución, menos escalamientos y mejores calificaciones.
  const HISTORICO = 120;
  for (let k = 0; k < HISTORICO; k++) {
    const avance = k / HISTORICO; // 0 = hace 6 meses, 1 = hace unos 2 semanas
    const it = elegir(items);
    const creadoEn = sumarMinutosHabiles(new Date(ahora.getTime() - (185 - avance * 172) * 86_400_000), Math.floor(azar() * 430));
    const prioridad = calcularPrioridad(it.impacto, it.urgencia);
    const sla = slaPorPrioridad[prioridad];
    const { venceRespuestaEn, venceSolucionEn } = calcularVencimientos(creadoEn, sla);
    const cancelado = azar() < 0.06;
    const escalado = !cancelado && azar() < 0.4 - avance * 0.25;
    const tecnico = cancelado ? null : escalado ? n2 : elegir(tecnicos);
    const avanzar = (min: number) => (sla.soloHorarioHabil ? sumarMinutosHabiles(creadoEn, min) : new Date(creadoEn.getTime() + min * 60_000));
    const primeraRespuestaEn = cancelado ? null : avanzar(Math.floor(sla.minutosRespuesta * (0.2 + azar() * (1.3 - avance * 0.6))));
    const resueltoEn = cancelado ? null : avanzar(Math.floor(sla.minutosSolucion * (0.15 + azar() * (1.35 - avance * 0.6))));
    const cerradoEn = resueltoEn ? new Date(resueltoEn.getTime() + 3 * 3_600_000) : null;
    const nota = cerradoEn && azar() < 0.75 ? Math.min(5, Math.max(1, Math.round(3 + avance * 1.3 + (azar() - 0.5) * 2))) : null;
    const ticket = await db.ticket.create({
      data: {
        codigo: siguienteCodigo(creadoEn),
        tipo: it.tipo, titulo: it.titulo, descripcion: it.descripcion, categoriaId: it.categoriaId, servicioId: it.servicioId,
        aulaUbicacion: elegir(aulas), impacto: it.impacto, urgencia: it.urgencia, prioridad,
        estado: cancelado ? "CANCELADO" : "CERRADO",
        solicitanteId: elegir(docentes).id, tecnicoId: tecnico?.id, nivelSoporte: escalado ? "N2" : "N1", fueEscalado: escalado,
        venceRespuestaEn, venceSolucionEn, primeraRespuestaEn, resueltoEn, cerradoEn,
        minutosEnEspera: !cancelado && azar() < 0.15 ? 30 + Math.floor(azar() * 120) : 0,
        solucion: resueltoEn ? "Se atendió el caso y se verificó con el docente que todo funciona correctamente." : null,
        calificacion: nota, creadoEn,
      },
    });
    const pasos: [EstadoTicket, EstadoTicket, Date][] = cancelado
      ? [["NUEVO", "CANCELADO", new Date(creadoEn.getTime() + 30 * 60_000)]]
      : [["NUEVO", "ASIGNADO", primeraRespuestaEn!], ["ASIGNADO", "RESUELTO", resueltoEn!], ["RESUELTO", "CERRADO", cerradoEn!]];
    for (const [de, a, cuando] of pasos) {
      await db.historialTicket.create({ data: { ticketId: ticket.id, usuarioId: (a === "ASIGNADO" || a === "RESUELTO" ? tecnico : null)?.id ?? null, campo: "estado", valorAnterior: de, valorNuevo: a, creadoEn: cuando } });
    }
  }

  // ---------- Tickets actuales: ordenados del más antiguo al más reciente, para que los cerrados sean los más viejos ----------
  const total = items.length;
  for (let i = 0; i < total; i++) {
    const it = items[i];
    const estado = estados[i];
    // Los tickets abiertos son recientes (así la bandeja muestra el semáforo en verde, amarillo y rojo);
    // los resueltos también (para que el docente aún pueda confirmarlos antes del cierre automático);
    // los cerrados y cancelados se reparten en las últimas semanas.
    const abierto = !["RESUELTO", "CERRADO", "CANCELADO"].includes(estado);
    const reciente = abierto || estado === "RESUELTO";
    const creadoEn = reciente
      ? new Date(ahora.getTime() - Math.floor(10 + azar() * 3 * 1440) * 60_000)
      : sumarMinutosHabiles(new Date(ahora.getTime() - (Math.round(((total - i) / total) * 40) + 3) * 86_400_000), Math.floor(azar() * 400));
    const noFuturo = (d: Date) => new Date(Math.min(d.getTime(), ahora.getTime()));
    const prioridad = calcularPrioridad(it.impacto, it.urgencia);
    const sla = slaPorPrioridad[prioridad];
    const { venceRespuestaEn, venceSolucionEn } = calcularVencimientos(creadoEn, sla);
    const solicitante = elegir(docentes);
    const atendido = estado !== "NUEVO" && estado !== "CANCELADO";
    const escalado = estado === "ESCALADO_N2" || (estado === "CERRADO" && azar() < 0.25);
    const tecnico = !atendido ? null : escalado ? n2 : elegir(tecnicos);
    const primeraRespuestaEn = atendido ? noFuturo(new Date(creadoEn.getTime() + Math.floor(azar() * sla.minutosRespuesta * 1.3 + 5) * 60_000)) : null;
    const resuelto = estado === "RESUELTO" || estado === "CERRADO";
    const resueltoEn = resuelto ? noFuturo(new Date(creadoEn.getTime() + Math.floor(azar() * sla.minutosSolucion * 1.2 + 30) * 60_000)) : null;
    const cerradoEn = estado === "CERRADO" && resueltoEn ? noFuturo(new Date(resueltoEn.getTime() + 3 * 3_600_000)) : null;

    const ticket = await db.ticket.create({
      data: {
        codigo: siguienteCodigo(creadoEn),
        tipo: it.tipo,
        titulo: it.titulo,
        descripcion: it.descripcion,
        categoriaId: it.categoriaId,
        servicioId: it.servicioId,
        aulaUbicacion: elegir(aulas),
        impacto: it.impacto,
        urgencia: it.urgencia,
        prioridad,
        estado,
        solicitanteId: solicitante.id,
        tecnicoId: tecnico?.id,
        nivelSoporte: escalado ? "N2" : "N1",
        fueEscalado: escalado,
        venceRespuestaEn,
        venceSolucionEn,
        primeraRespuestaEn,
        resueltoEn,
        cerradoEn,
        enEsperaDesde: estado === "EN_ESPERA" ? new Date(ahora.getTime() - 2 * 3_600_000) : null,
        solucion: resuelto ? "Se atendió el caso y se verificó con el docente que todo funciona correctamente." : null,
        calificacion: cerradoEn && azar() < 0.8 ? 3 + Math.floor(azar() * 3) : null,
        creadoEn,
      },
    });

    // Historial de estados coherente con el estado final
    const camino: EstadoTicket[] = (() => {
      switch (estado) {
        case "NUEVO": return [];
        case "ASIGNADO": return ["ASIGNADO"];
        case "EN_PROCESO": return ["ASIGNADO", "EN_PROCESO"];
        case "EN_ESPERA": return ["ASIGNADO", "EN_PROCESO", "EN_ESPERA"];
        case "ESCALADO_N2": return ["ASIGNADO", "EN_PROCESO", "ESCALADO_N2"];
        case "RESUELTO": return ["ASIGNADO", "EN_PROCESO", "RESUELTO"];
        case "REABIERTO": return ["ASIGNADO", "EN_PROCESO", "RESUELTO", "REABIERTO"];
        case "CERRADO": return escalado ? ["ASIGNADO", "EN_PROCESO", "ESCALADO_N2", "EN_PROCESO", "RESUELTO", "CERRADO"] : ["ASIGNADO", "EN_PROCESO", "RESUELTO", "CERRADO"];
        case "CANCELADO": return ["CANCELADO"];
      }
    })();
    let anterior: EstadoTicket = "NUEVO";
    let t = creadoEn.getTime();
    for (const nuevo of camino) {
      t += 20 * 60_000;
      const actor = nuevo === "CANCELADO" || nuevo === "CERRADO" || nuevo === "REABIERTO" ? solicitante : tecnico ?? jefe;
      await db.historialTicket.create({
        data: { ticketId: ticket.id, usuarioId: actor.id, campo: "estado", valorAnterior: anterior, valorNuevo: nuevo, creadoEn: new Date(Math.min(t, ahora.getTime())) },
      });
      anterior = nuevo;
    }

    if (atendido && tecnico) {
      await db.comentario.create({
        data: { ticketId: ticket.id, autorId: tecnico.id, texto: "Recibido, estamos revisando tu caso.", creadoEn: primeraRespuestaEn ?? creadoEn },
      });
    }
    if (estado === "EN_ESPERA" && tecnico) {
      await db.comentario.create({
        data: { ticketId: ticket.id, autorId: tecnico.id, texto: "¿Podrías indicarnos en qué horario estarás en el aula para revisar el equipo?" },
      });
    }
  }

  for (const [a, ultimo] of contador) await db.correlativoTicket.create({ data: { anio: a, ultimo } });

  // Un problema que agrupa incidentes de red
  const problema = await db.problema.create({
    data: { titulo: "Cortes de Wi-Fi recurrentes en el pabellón B", descripcion: "Varios docentes reportan cortes de conexión.", estado: "EN_ANALISIS", creadoPorId: jefe.id },
  });
  await db.ticket.updateMany({
    where: { categoriaId: cat["Red e internet"].id, tipo: "INCIDENTE", creadoEn: { gte: new Date(ahora.getTime() - 30 * 86_400_000) } },
    data: { problemaId: problema.id },
  });

  console.log(`Listo: ${await db.usuario.count()} usuarios, ${await db.ticket.count()} tickets.`);
  console.log(`Contraseña de todos los usuarios de prueba: ver README (dominio @${DOMINIO}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
