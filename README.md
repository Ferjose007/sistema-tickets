# Mesa de Servicio TI – Euroamerican College

Sistema de gestión de tickets basado en ITIL 4 para que los docentes reporten incidentes y soliciten servicios de TI. El contexto completo está en [`docs/CONTEXTO_PROYECTO_TICKETS.md`](docs/CONTEXTO_PROYECTO_TICKETS.md). Para instalarlo en otra computadora, sigue [`docs/INSTALACION.md`](docs/INSTALACION.md).

## Stack

- Next.js 16 (App Router) + TypeScript
- Prisma 7 con SQLite en desarrollo (adaptador `better-sqlite3`); PostgreSQL en producción
- Auth.js v5 (correo y contraseña, sesión JWT)
- Tailwind CSS 4 + shadcn/ui
- Vitest para la lógica de negocio

## Puesta en marcha

Requisitos: Node.js 22 o superior.

```bash
npm install                 # instala dependencias y genera el cliente Prisma
cp .env.example .env        # luego genera AUTH_SECRET con: npx auth secret
npx prisma migrate dev      # crea la base de datos SQLite (prisma/dev.db)
npm run db:seed             # carga los datos de prueba
npm run dev                 # http://localhost:3000
```

Otros comandos:

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de la lógica de negocio (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Build de producción |
| `npm run db:reset` | Borra la base, aplica las migraciones y vuelve a cargar el seed |
| `npx prisma studio` | Explorador visual de la base de datos |

## Usuarios de prueba (seed)

Todos usan la contraseña **`Demo2026!`** (solo para desarrollo).

| Rol | Correo |
| --- | --- |
| Jefe de TI | `jefe.ti@euroamerican.test` |
| Técnico N1 | `tecnico1@euroamerican.test`, `tecnico2@euroamerican.test` |
| Técnico N2 | `soporte.n2@euroamerican.test` |
| Docentes | `docente1@euroamerican.test` … `docente8@euroamerican.test` |

El seed también crea las 7 categorías, los 6 servicios del catálogo, los SLA iniciales, 8 artículos de conocimiento, 1 problema y 150 tickets: 30 recientes en estados variados y 120 cerrados o cancelados en los últimos 6 meses, para que el panel de indicadores muestre una tendencia (la atención mejora mes a mes).

## Estructura

```
prisma/
  schema.prisma          Modelo de datos (sección 6)
  seed.ts                Datos de prueba
src/
  auth.ts, auth.config.ts  Auth.js (login con correo y contraseña)
  proxy.ts               Protege las rutas y verifica el rol (antes "middleware")
  lib/
    negocio/             Reglas de negocio puras, con pruebas
      prioridad.ts       Matriz impacto × urgencia (5.1)
      sla.ts             Vencimientos, pausa y semáforo (5.2)
      horario.ts         Horario escolar lun–vie 08:40–15:50, America/Lima
      estados.ts         Transiciones de estado y permisos (5.3)
      codigo.ts          Código TK-AAAA-NNNNN (5.6)
      atencion.ts        Quién atiende cada ticket y qué cambia en cada transición
      avisos.ts          A quién se avisa en cada evento y el texto del aviso
      busqueda.ts        Búsqueda por relevancia en la base de conocimiento
      indicadores.ts     Indicadores del panel (sección 11) y tendencia mensual
      problemas.ts       Reglas de problemas: causa raíz y vínculo de incidentes
      calificacion.ts    Quién puede calificar y cuándo
      administracion.ts  Validación de usuarios, categorías y servicios; reglas de cambio de rol
      duracion.ts        Plazos de SLA en minutos, horas o días escolares
    tickets/             Validación (Zod), permisos y servicio de tickets
    almacenamiento.ts    Guardado de adjuntos (carpeta local; interfaz para pasar a la nube)
    correo.ts            Envío de correos con Nodemailer (o a la consola sin SMTP)
    notificaciones.ts    Registro de avisos en el sistema y envío de correos
    conocimiento.ts      Consultas de la base de conocimiento y sugerencias
    problemas.ts         Consultas y cambios de problemas
    panel.ts             Rango de fechas y datos del panel
    administracion.ts    Consultas y cambios de usuarios, categorías y catálogo
    tareas-programadas.ts Cierre automático cada 15 minutos (se inicia en src/instrumentation.ts)
    navegacion.ts        Menú y permisos de ruta por rol
    sesion.ts            requerirUsuario(roles): control de acceso en el servidor
    db.ts                Cliente Prisma
  app/
    login/               Inicio de sesión
    (app)/               Páginas con sesión (layout con menú por rol)
tests/unit/              Pruebas Vitest
```

## Seguridad

- Las contraseñas se guardan con bcrypt.
- El acceso por rol se verifica dos veces: en `proxy.ts` y en cada página o acción con `requerirUsuario()`.
- La configuración va en `.env`, que no se sube al repositorio.

## Decisiones y supuestos

- **Cache Components desactivado** en `next.config.ts`: todas las páginas leen la sesión en cada request.
- **SLA de P1 y P2**: corren en tiempo real desde el momento hábil en que se crea el ticket. **P3 y P4** cuentan solo minutos del horario escolar (1 día escolar = 430 min).
- **Feriados y vacaciones** todavía no se descuentan del SLA.
- **Impacto inicial**: al reportar, el docente indica a quiénes afecta (solo a mí / mi aula o grupo / un nivel o todo el colegio). Con eso y la urgencia se calcula la prioridad, que el técnico N1 confirma o ajusta.
- **Adjuntos**: hasta 3 imágenes (JPG, PNG, WEBP, GIF) o PDF de 10 MB cada uno. El servidor revisa la firma real del archivo, no solo la extensión. Se descargan por `/api/adjuntos/[id]`, solo si el usuario puede ver el ticket.
- Un docente que abre el ticket de otra persona recibe "no encontrado" (no se revela que el ticket existe).
- **Niveles de soporte**: N1 atiende los tickets de primer nivel; al escalar, el ticket pasa a la cola de N2 sin técnico y lo toma un N2. El jefe de TI puede atender cualquiera. El N2 solo ve en su bandeja los escalados y los suyos.
- **Primera respuesta**: se registra cuando un técnico se asigna el ticket, lo empieza a atender o publica su primer comentario público.
- **Pausa del SLA**: al salir de EN_ESPERA, el vencimiento de solución se corre lo que duró la pausa. Al reclasificar, los vencimientos se recalculan con el SLA de la nueva prioridad.
- **Acciones del docente**: cancelar (NUEVO o ASIGNADO), y ante un ticket RESUELTO, confirmar la solución (CERRADO) o reabrirlo. Al cerrar, el docente califica la atención de 1 a 5 con un comentario opcional, una sola vez. Si el docente no responde en 3 días escolares, el ticket se cierra solo.
- **Sesión**: en cada request se verifica en la base que el usuario exista y esté activo, y se usa su rol actual.
- **Avisos (HU-06)**: el docente recibe correo y aviso en el sistema cuando le asignan técnico, cuando se resuelve o se cierra su ticket y cuando un técnico le comenta. Los técnicos reciben avisos solo en el sistema: comentarios del docente, reaperturas, cierres y, para N2, escalamientos. Nadie recibe el aviso de su propio cambio y las notas internas no avisan. El correo se envía después de responder, así que un fallo del SMTP no afecta la operación.
- **Correo en desarrollo**: si `SMTP_HOST` está vacío, los correos se muestran en la consola del servidor con el prefijo `[correo simulado]`. Para enviarlos de verdad, completa las variables `SMTP_*` y `APP_URL` en `.env` (por ejemplo, con el SMTP de Google Workspace o Microsoft 365 del colegio).
- **Solicitudes (HU-05)**: el título y la categoría salen del servicio elegido; el impacto inicial es bajo y el técnico N1 lo ajusta.
- **SLA (HU-08)**: el detalle del ticket muestra los dos plazos (primera respuesta y solución) con su semáforo: verde, amarillo al 75 % del plazo, rojo al vencer, en pausa mientras está EN_ESPERA, y al final «Cumplido» o «Fuera de plazo». La bandeja muestra cuántos tickets están vencidos o por vencer. El jefe de TI edita los SLA en Administración, en minutos, horas o días escolares; los cambios se aplican a los tickets nuevos y a los que se reclasifican, no a los ya abiertos.
- **Cierre automático**: corre dentro del servidor cada 15 minutos. Si el colegio lo despliega en un hosting sin servidor permanente, pon `TAREAS_PROGRAMADAS=false`, define `CRON_SECRET` y llama a `POST /api/tareas/cierre-automatico` con `Authorization: Bearer <CRON_SECRET>` desde un cron. Sin `CRON_SECRET`, esa ruta responde 404. El historial lo registra como hecho por «Sistema».
- **Base de conocimiento (HU-09)**: los docentes buscan sin preocuparse por acentos ni mayúsculas, y los resultados se ordenan por relevancia (el título pesa más que el contenido). Al escribir el título de un incidente aparecen hasta 3 artículos relacionados. Los técnicos crean y editan artículos, los guardan como borrador o los publican, y pueden partir de la solución de un ticket resuelto. Solo se cuentan las consultas de docentes.
- **Calificación (HU-11)**: la tarjeta aparece solo al docente dueño de un ticket CERRADO sin calificar (también si se cerró solo). Se guarda con un `updateMany` que exige `calificacion: null`, así que dos envíos simultáneos no pueden calificar dos veces. El correo de cierre invita a calificar.
- **Problemas (HU-12)**: el jefe de TI crea un problema, le vincula incidentes por código y registra la causa raíz; no puede marcarlo resuelto sin ella. Solo se vinculan incidentes (no solicitudes) y cada uno a un único problema. La lista muestra los abiertos por defecto y avisa qué categorías acumulan 3 o más incidentes sin problema en los últimos 30 días.
- **Panel (HU-10)**: cuenta los tickets **creados** en el rango elegido (por defecto, los últimos 6 meses). % dentro del SLA, % en N1 y MTTR se calculan sobre los que ya se resolvieron; el MTTR descuenta el tiempo en espera y usa tiempo real, como indica la sección 11. Cada medida de la tendencia va en su propio gráfico (nunca dos ejes) y hay una vista en tabla.
- **Administración**: el jefe de TI gestiona en Administración los SLA, los usuarios, las categorías y el catálogo de servicios. Las cuentas, categorías y servicios no se borran: se desactivan, para conservar el historial de los tickets. Una categoría o un servicio inactivo deja de ofrecerse en los formularios nuevos; los tickets que ya lo usan no cambian. La contraseña se escribe al crear el usuario (8 o más caracteres, con letras y números) y se puede reemplazar al editarlo; se guarda con bcrypt. Nadie puede desactivarse a sí mismo ni quitarse el rol de jefe, y siempre queda al menos un jefe de TI activo. Si un técnico se desactiva o su nuevo rol ya no atiende el nivel de alguno de sus tickets abiertos, esos tickets vuelven a la cola sin técnico y el historial lo registra.
- **Rendimiento**: con 5 030 tickets, la consulta de la bandeja tarda unos 13 ms (meta: menos de 2 s).

## Avance por sprint

- [x] **Sprint 0**: proyecto base, esquema, seed, login, layout y roles
- [x] **Sprint 1**: HU-01 (login y roles), HU-02 (registrar incidente con adjuntos), HU-03 (mis tickets, detalle, historial y comentarios)
- [x] **Sprint 2**: HU-04 (bandeja por prioridad y vencimiento, filtros, asignarse), HU-07 (escalar a N2 con motivo) y acciones de atención
- [x] **Sprint 3**: HU-05 (catálogo de servicios en tarjetas y solicitudes), HU-06 (avisos por correo y en el sistema)
- [x] **Sprint 4**: HU-08 (SLA con semáforo, alertas, pausa y edición), HU-09 (base de conocimiento con buscador y sugerencias), cierre automático
- [x] **Sprint 5**: HU-10 (panel de indicadores con filtro de fechas), HU-11 (calificación 1–5), HU-12 (problemas y causa raíz)
- [x] **Administración** (sección 3): usuarios, categorías y catálogo de servicios desde la interfaz del jefe de TI
