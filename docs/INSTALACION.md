# Instalar el sistema en otra computadora

Guía para levantar la Mesa de Servicio TI desde cero en una computadora nueva (Windows, macOS o Linux). Toma unos 10 minutos.

## 1. Requisitos

| Programa | Versión | Cómo comprobarlo |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 22 o superior (LTS) | `node -v` |
| [Git](https://git-scm.com) | Cualquiera reciente | `git --version` |

No hace falta instalar una base de datos: el sistema usa SQLite, que es un archivo dentro del proyecto.

## 2. Descargar el proyecto

```powershell
git clone https://github.com/Ferjose007/sistema-tickets.git
cd sistema-tickets
```

## 3. Instalar dependencias

```powershell
npm install
```

Esto también genera el cliente de Prisma (`src/generated/prisma`).

## 4. Crear el archivo de configuración

El archivo `.env` no se sube a GitHub porque guarda secretos. Se crea a partir del ejemplo:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# macOS o Linux
cp .env.example .env
```

Luego genera la clave de las sesiones:

```powershell
npx auth secret
```

El comando guarda `AUTH_SECRET` en un archivo `.env.local`, que Next.js lee junto con `.env`. No hace falta cambiar nada más para trabajar en local; los correos se muestran en la consola mientras `SMTP_HOST` esté vacío.

## 5. Crear la base de datos y cargar los datos de prueba

```powershell
npx prisma migrate dev
npm run db:seed
```

El primer comando crea `prisma/dev.db` con todas las tablas. El segundo carga usuarios, catálogo, artículos, un problema y 150 tickets de ejemplo.

## 6. Levantar el sistema

```powershell
npm run dev
```

Abre http://localhost:3000. Los usuarios de prueba y su contraseña están en el [README](../README.md#usuarios-de-prueba-seed).

## 7. Comprobar que todo funciona (opcional)

```powershell
npm test        # 77 pruebas de las reglas de negocio
npm run lint    # revisión del código
npm run build   # build de producción
```

## Trabajar en las dos computadoras

Antes de empezar, trae los últimos cambios; al terminar, súbelos:

```powershell
git pull
```

```powershell
git add -A
git commit -m "Describe el cambio"
git push
```

Si al hacer `git pull` llegan migraciones nuevas (carpeta `prisma/migrations`), ejecuta `npx prisma migrate dev`. Si cambiaron las dependencias (`package.json`), ejecuta `npm install`.

La base de datos (`prisma/dev.db`), los adjuntos (`uploads/`) y el `.env` son propios de cada computadora y no se sincronizan.

## Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `npm install` falla al compilar `better-sqlite3` | Usa Node.js 22 LTS. En Windows, si persiste, instala las "Build Tools for Visual Studio" con la carga "Desarrollo para el escritorio con C++". |
| Error `Cannot find module '@/generated/prisma'` | Ejecuta `npx prisma generate`. |
| La página de inicio de sesión no deja entrar a nadie | Faltan los datos: ejecuta `npm run db:seed`. |
| Error de `AUTH_SECRET` o `MissingSecret` | Ejecuta `npx auth secret` (paso 4). |
| El puerto 3000 está ocupado | Next.js usa el 3001; cambia `APP_URL` en `.env` para que los enlaces de los correos apunten bien. |
| Quiero volver a los datos iniciales | `npm run db:seed` borra y recarga todo (cierra las sesiones abiertas). |

## Documentos del proyecto

En esta carpeta `docs/`:

- `CONTEXTO_PROYECTO_TICKETS.md`: requisitos, reglas de negocio e historias de usuario.
- `Proyecto_Gestion_de_Servicios_TI_Euroamerican_College_v2.docx`: informe actualizado con la sección de implementación.
- `Proyecto_Gestion_de_Servicios_TI_Euroamerican_College.docx`: versión anterior del informe.
