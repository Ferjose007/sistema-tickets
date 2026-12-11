# Sistema de Gestión de Tickets – Euroamerican College

Este documento es el punto de partida para desarrollar el software en Claude Code. Junto con él va el informe en Word (`Proyecto_Gestion_de_Servicios_TI_Euroamerican_College.docx`), donde están la empresa, la realidad problemática y la propuesta completa.

> **Para Claude Code:** lee este archivo completo antes de escribir código. Trabaja sprint por sprint según la sección 9. Al terminar cada historia de usuario, verifica que cumpla su criterio de aceptación y la Definición de Terminado (sección 10).

---

## 1. Contexto

- **Curso:** Gestión de Servicios de TI (basado en ITIL 4). El desarrollo se organiza con Scrum.
- **Empresa:** Euroamerican College (Colegio Euroamericano S.A.C.), un colegio privado IB y bilingüe en Pachacámac, Lima, con niveles Early Years, Primaria, Secundaria y Diploma IB.
- **Problema:** los docentes piden soporte de TI por WhatsApp, por correo o en persona. No hay registro, priorización, seguimiento, SLA ni indicadores.
- **Solución:** una **mesa de servicio (Service Desk)** con un software de tickets que sea el único canal para que los docentes reporten incidentes y soliciten servicios de TI.
- **Usuario principal:** el docente.

## 2. Objetivos del software

1. Centralizar el 100 % de los pedidos de TI de los docentes en un solo canal.
2. Clasificar y priorizar cada ticket por impacto × urgencia.
3. Controlar los tiempos de respuesta y solución (SLA) por prioridad, con alertas.
4. Generar indicadores para la mejora continua.

## 3. Roles del sistema

| Rol | Qué puede hacer |
| --- | --- |
| `DOCENTE` | Crear tickets (incidentes o solicitudes), ver y comentar solo los suyos, adjuntar archivos, consultar la base de conocimiento, confirmar la solución y calificarla (1 a 5) |
| `TECNICO_N1` | Ver la bandeja de todos los tickets, asignarse tickets, clasificarlos y priorizarlos, cambiar su estado, resolver, escalar a N2 y crear artículos de conocimiento |
| `TECNICO_N2` | Lo mismo que N1 para los tickets escalados o asignados a él |
| `JEFE_TI` | Todo lo anterior. Además administra usuarios, categorías, catálogo de servicios y SLA, ve el panel de indicadores y gestiona problemas |

## 4. Prácticas ITIL 4 que implementa el software

| Práctica | Implementación |
| --- | --- |
| Mesa de servicio | Portal web como punto único de contacto |
| Gestión de incidentes | Tickets de tipo `INCIDENTE`: algo dejó de funcionar |
| Gestión de solicitudes de servicio | Tickets de tipo `SOLICITUD`, creados desde el catálogo de servicios |
| Gestión de niveles de servicio | SLA por prioridad, con vencimiento calculado y alertas |
| Gestión del conocimiento | Base de artículos con soluciones frecuentes |
| Gestión de problemas | Agrupar incidentes repetidos en un `PROBLEMA` con causa raíz |
| Mejora continua | Panel de indicadores y encuesta de satisfacción |

## 5. Reglas de negocio

### 5.1 Matriz de prioridades (impacto × urgencia)

| Impacto \ Urgencia | Alta (la clase está detenida) | Media (hay alternativa) | Baja (puede esperar) |
| --- | --- | --- | --- |
| **Alto** (un nivel o todo el colegio) | P1 Crítica | P2 Alta | P3 Media |
| **Medio** (un aula o un grupo de docentes) | P2 Alta | P3 Media | P4 Baja |
| **Bajo** (un solo docente) | P3 Media | P4 Baja | P4 Baja |

El docente indica la urgencia al crear el ticket. El técnico N1 confirma o ajusta el impacto y la urgencia, y el sistema **calcula la prioridad de forma automática** con esta matriz.

### 5.2 SLA por prioridad (valores iniciales, editables por `JEFE_TI`)

| Prioridad | Ejemplo | Primera respuesta | Solución |
| --- | --- | --- | --- |
| P1 Crítica | Se cae el aula virtual o el internet de todo el colegio | 15 min | 4 h |
| P2 Alta | El proyector de un aula falla durante la clase | 30 min | 8 h |
| P3 Media | Un docente no puede entrar a su correo | 2 h | 2 días escolares |
| P4 Baja | Pedido para instalar un software | 1 día escolar | 5 días escolares |

- **Horario escolar:** lunes a viernes, de 08:40 a 15:50 (hora de Lima, America/Lima). Los SLA de P3 y P4 cuentan solo horas hábiles. Los de P1 y P2 corren en tiempo real dentro del horario escolar. *(Este horario es un supuesto: confírmalo con el equipo.)*
- **Primera respuesta:** se cumple cuando un técnico se asigna el ticket o publica el primer comentario.
- **Pausa del SLA:** el reloj se detiene mientras el ticket está `EN_ESPERA` (por ejemplo, cuando se espera información del docente).
- **Alertas:** se marca en amarillo al llegar al 75 % del tiempo y en rojo cuando el plazo vence.

### 5.3 Estados del ticket y transiciones

```
NUEVO → ASIGNADO → EN_PROCESO ⇄ EN_ESPERA
                       ↓
               (escalar) → ESCALADO_N2 → EN_PROCESO
                       ↓
                   RESUELTO → CERRADO        (el docente confirma, o pasan 3 días escolares sin respuesta)
                       ↓
                   REABIERTO → EN_PROCESO    (el docente no está conforme)
CANCELADO: solo desde NUEVO o ASIGNADO (lo cancela el docente o el JEFE_TI)
```

- Para pasar a `RESUELTO` es obligatorio escribir la solución aplicada.
- Al pasar a `CERRADO` se le pide al docente una calificación de 1 a 5, que es opcional.
- Cada cambio de estado queda registrado en un historial con usuario, fecha y estado anterior y nuevo.

### 5.4 Categorías iniciales

- **Hardware de aula:** proyector, pizarra digital, parlantes, PC del aula.
- **Red e internet:** Wi-Fi, cableado, sin conexión.
- **Plataformas:** aula virtual, plataformas del IB, sistema de notas.
- **Cuentas y accesos:** correo institucional, contraseñas, permisos.
- **Software:** instalación, licencias, errores de programas.
- **Laboratorio de cómputo.**
- **Otros.**

### 5.5 Catálogo de servicios inicial (solicitudes)

Instalar software, crear una cuenta o un correo, restablecer una contraseña, reservar el laboratorio de cómputo, prestar equipos (laptop o proyector portátil) y apoyar en un evento o una clase especial.

### 5.6 Código del ticket

El formato es `TK-AAAA-NNNNN`; por ejemplo, `TK-2026-00001`. El correlativo empieza de nuevo cada año.

## 6. Modelo de datos sugerido

```
Usuario(id, nombre, email, password_hash, rol, nivel[EARLY_YEARS|PRIMARIA|SECUNDARIA|IB|null], activo, creado_en)
Categoria(id, nombre, descripcion, activa)
ServicioCatalogo(id, nombre, descripcion, categoria_id, activo)
SLA(id, prioridad[P1..P4], minutos_respuesta, minutos_solucion, solo_horario_habil)
Ticket(id, codigo, tipo[INCIDENTE|SOLICITUD], titulo, descripcion, categoria_id, servicio_id?,
       aula_ubicacion, impacto[ALTO|MEDIO|BAJO], urgencia[ALTA|MEDIA|BAJA], prioridad[P1..P4],
       estado, solicitante_id, tecnico_id?, nivel_soporte[N1|N2], problema_id?,
       vence_respuesta_en, vence_solucion_en, primera_respuesta_en?, resuelto_en?, cerrado_en?,
       minutos_en_espera, solucion?, calificacion?, comentario_calificacion?, creado_en, actualizado_en)
Comentario(id, ticket_id, autor_id, texto, es_interno, creado_en)      -- es_interno: solo lo ven los técnicos
Adjunto(id, ticket_id, nombre_archivo, ruta, tamano, subido_por, creado_en)
HistorialTicket(id, ticket_id, usuario_id, campo, valor_anterior, valor_nuevo, creado_en)
ArticuloConocimiento(id, titulo, contenido, categoria_id, autor_id, publicado, vistas, creado_en)
Problema(id, titulo, descripcion, causa_raiz?, estado[ABIERTO|EN_ANALISIS|RESUELTO], creado_por, creado_en)
Notificacion(id, usuario_id, ticket_id, mensaje, leida, creado_en)
```

## 7. Stack tecnológico propuesto

> **Decisión pendiente del equipo.** Si no se indica otra cosa, Claude Code debe usar este stack por defecto:

- **Frontend y backend:** Next.js (App Router) con TypeScript.
- **Base de datos:** PostgreSQL, o SQLite en desarrollo, a través del ORM Prisma.
- **Autenticación:** Auth.js (NextAuth) con correo y contraseña. Se deja preparado para conectar luego Google Workspace o Microsoft 365, que son las cuentas institucionales.
- **UI:** Tailwind CSS + shadcn/ui, en español, responsiva para que los docentes la usen desde el celular.
- **Correo:** Nodemailer, con un servidor SMTP configurable por variables de entorno.
- **Pruebas:** Vitest para la lógica (matriz de prioridades, cálculo de SLA, transiciones de estado) y Playwright para los flujos principales.
- **Datos de prueba (seed):** 1 jefe de TI, 2 técnicos N1, 1 técnico N2, 8 docentes de distintos niveles, las categorías, el catálogo, los SLA y unos 30 tickets de ejemplo en estados variados.

Alternativas válidas, si el curso las exige: Laravel + MySQL, o Spring Boot + React.

## 8. Product Backlog (historias de usuario)

| ID | Historia | Criterios de aceptación | Prioridad | Sprint |
| --- | --- | --- | --- | --- |
| HU-01 | Como docente, quiero iniciar sesión con mi cuenta institucional para registrar mis tickets | Login con correo y contraseña; las rutas están protegidas por rol; se puede cerrar sesión | Alta | 1 |
| HU-02 | Como docente, quiero registrar un incidente con categoría, descripción, aula y adjunto para que soporte lo atienda | El formulario valida los campos; los adjuntos son de hasta 10 MB (imágenes o PDF); se genera el código `TK-AAAA-NNNNN`; el estado inicial es `NUEVO` | Alta | 1 |
| HU-03 | Como docente, quiero ver el estado de mis tickets | Lista con filtros por estado; detalle con historial y comentarios; el docente solo ve sus propios tickets | Alta | 1 |
| HU-04 | Como técnico, quiero una bandeja de tickets ordenada por prioridad | La prioridad se calcula con la matriz 5.1; la bandeja se ordena por prioridad y vencimiento; hay filtros por estado, categoría y asignado; el técnico puede asignarse un ticket | Alta | 2 |
| HU-07 | Como técnico, quiero escalar un ticket a N2 cuando no puedo resolverlo | Botón Escalar con motivo obligatorio; el estado pasa a `ESCALADO_N2`; el cambio queda en el historial | Media | 2 |
| HU-05 | Como docente, quiero solicitar servicios de un catálogo | El catálogo se muestra en tarjetas; se crea un ticket de tipo `SOLICITUD` con el servicio elegido | Media | 3 |
| HU-06 | Como docente, quiero recibir un correo cuando mi ticket cambie de estado | Se envía un correo en asignación, resolución, cierre y comentario público; también hay notificaciones dentro del sistema | Media | 3 |
| HU-08 | Como jefe de TI, quiero tiempos máximos por prioridad con alertas de vencimiento | Se calcula el vencimiento según la sección 5.2; hay indicador verde, amarillo o rojo; el reloj se pausa en `EN_ESPERA`; los SLA se pueden editar | Media | 4 |
| HU-09 | Como docente, quiero consultar soluciones frecuentes antes de abrir un ticket | Base de conocimiento con buscador; al escribir el título del ticket se sugieren artículos relacionados | Baja | 4 |
| HU-10 | Como jefe de TI, quiero un panel de indicadores | Muestra tickets por estado y categoría, % dentro del SLA, % resuelto en N1, MTTR, satisfacción promedio y tendencia mensual; se puede filtrar por fechas | Baja | 5 |
| HU-11 | Como docente, quiero calificar la atención al cerrar mi ticket | Calificación de 1 a 5 con comentario opcional; solo se califica una vez | Baja | 5 |
| HU-12 | Como jefe de TI, quiero agrupar incidentes repetidos para hallar su causa raíz | Crear un problema y vincularle tickets; registrar la causa raíz; listar los problemas abiertos | Baja | 5 |

## 9. Plan de sprints (Scrum, 2 semanas cada uno)

| Sprint | Semanas | Meta | Historias | Práctica ITIL |
| --- | --- | --- | --- | --- |
| 0 (setup) | — | Proyecto base, BD, seed, layout y roles | — | — |
| 1 | 1–2 | Registro de tickets | HU-01, HU-02, HU-03 | Mesa de servicio, incidentes |
| 2 | 3–4 | Atención y priorización | HU-04, HU-07 | Gestión de incidentes |
| 3 | 5–6 | Catálogo y avisos | HU-05, HU-06 | Solicitudes de servicio |
| 4 | 7–8 | SLA y base de conocimiento | HU-08, HU-09 | Niveles de servicio, conocimiento |
| 5 | 9–10 | Reportes y mejora continua | HU-10, HU-11, HU-12 | Mejora continua, problemas |

**Roles Scrum:** el Product Owner es la Jefatura de TI o la Coordinación Académica; el Scrum Master es un integrante del grupo; el equipo de desarrollo son los integrantes del grupo. Un grupo de docentes piloto valida cada incremento en la Sprint Review.

## 10. Definición de Terminado (DoD)

Una historia está terminada cuando:

- Cumple todos sus criterios de aceptación.
- La lógica de negocio tiene pruebas automáticas que pasan (prioridad, SLA, transiciones).
- La interfaz está en español y funciona en escritorio y en el celular.
- No tiene errores críticos abiertos.
- Se actualizaron el README y el seed si hacía falta.

## 11. Indicadores que debe calcular el sistema

| Indicador | Fórmula | Meta |
| --- | --- | --- |
| % dentro del SLA | tickets resueltos antes de `vence_solucion_en` / tickets resueltos | ≥ 90 % |
| % resuelto en N1 | tickets resueltos sin escalar / tickets resueltos | ≥ 70 % |
| MTTR | promedio de (`resuelto_en` − `creado_en` − tiempo en espera) | Bajar mes a mes |
| Tiempo de primera respuesta | promedio de (`primera_respuesta_en` − `creado_en`) | Dentro del SLA |
| Satisfacción | promedio de `calificacion` | ≥ 4 / 5 |
| Tickets por categoría | conteo agrupado | — (para detectar problemas) |

## 12. Requisitos no funcionales

- Interfaz 100 % en español y responsiva, porque los docentes reportan desde el aula.
- Seguridad: contraseñas con hash (bcrypt o argon2), control de acceso por rol en el servidor (no solo en la UI) y validación de entradas con Zod.
- Zona horaria America/Lima en todos los cálculos de fecha y SLA.
- Los adjuntos se guardan en una carpeta local (`/uploads`) en desarrollo; dejar una abstracción para pasar luego a almacenamiento en la nube.
- Rendimiento: la bandeja debe cargar en menos de 2 segundos con 5 000 tickets (paginación en el servidor).
- La configuración va en `.env`, nunca en el repositorio.

## 13. Primer paso sugerido en Claude Code

1. Leer este archivo y el Word.
2. Confirmar el stack con el equipo (sección 7).
3. Ejecutar el **Sprint 0**: crear el proyecto, el esquema Prisma de la sección 6, el seed, el layout con navegación por rol y el login.
4. Continuar con el Sprint 1 (HU-01 a HU-03).
