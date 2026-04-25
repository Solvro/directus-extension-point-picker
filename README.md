# Directus Point Picker Interface

A custom Directus interface for **picking pixel coordinates on a plan
image**. The editor clicks somewhere on the rendered image; the click
position (in the image's natural pixel space) is saved to the field as:

```json
{ "x": 812, "y": 547 }
```

The image isn't configured per-field — instead the interface fetches it
from a **singleton collection** (e.g. `app_config.festival_plan`), so
every Point Picker field in the database points at the same plan. Swap
the plan in one place and every editor sees the new image immediately.

When that source field is empty the interface renders in a **disabled
state** with a message explaining what's missing — the field still
exists, it just can't be used until a plan is assigned.

## What it's for

Built originally for Juwenalia (a Polish university festival): editors
place pins on the festival's plan PNG, the mobile app reads
`{x, y}` and renders pins at those exact coordinates without any GPS
projection. The same idea applies anywhere you want to mark spots on a
fixed image — floor plans, seating charts, region maps, etc.

## Why pixel-space?

Coordinates are stored in the **source image's natural pixel space**,
not in CSS pixels. The interface does the click-to-natural conversion
on the fly. That means:

- Editor browser size doesn't matter — `{x: 812, y: 547}` is the same
  point regardless of screen.
- Replacing the plan with a higher-res version invalidates the
  coordinates (intentional — pixel coords are tied to a specific image).
- Consumers (mobile apps, etc.) can render at any size by scaling the
  saved `{x, y}` against their displayed image dimensions.

## Install

### From source

```bash
git clone <this repo>
cd juwenalia-point-picker
npm install
npm run build
```

The build emits `dist/index.js`. Drop the folder into your Directus
instance:

```
<directus-root>/extensions/directus-extension-point-picker/
  package.json
  dist/index.js
```

Restart Directus (or wait for hot-reload). The **Point Picker**
interface appears under the *Selection* group in the field interface
dropdown.

### As an npm package

If you publish this to a private/public npm registry:

```bash
cd <directus-root>
npm install directus-extension-point-picker
```

Directus auto-discovers extensions in `node_modules` whose `package.json`
has the `directus:extension` field.

## Configure

You need three things in your Directus data model:

### 1. A "plan source" collection

A singleton collection that holds the plan image reference. Most projects
already have something like this (`app_config`, `settings`,
`global_config`…).

If you don't, create one:

- **Type:** Singleton (one row only)
- **Add field:** `festival_plan` (or whatever name) of type
  **Image** / *directus_files* M2O.
- Upload the plan image and assign it to that field.

### 2. A field that uses Point Picker

In the collection that should store coordinates (e.g. `locations`),
create a field of type **JSON**.

In the field's interface dropdown pick **Point Picker** (under
*Selection*), then configure:

| Option              | Default          | Notes                                                        |
| ------------------- | ---------------- | ------------------------------------------------------------ |
| **Source collection** | `app_config`   | Singleton collection holding the plan reference.             |
| **Source field**      | `festival_plan` | Field on that collection — must be a `directus_files` M2O.   |
| **Marker colour**     | `#FF3B30`      | Colour of the dot drawn at the saved point.                  |

### 3. Permissions

The interface calls `GET /items/<sourceCollection>?fields=<sourceField>`
on every load. Make sure the editor's role has at least **read** access
to that collection and field. Without it, the interface shows an error
and the field stays disabled.

## Use

Open any item in the configured collection and you'll see the plan
image rendered inline.

- **Click** anywhere on the image to set the point. A dot appears at
  the click position.
- **Click again** to move the point.
- **Clear** to remove the saved value (the field becomes `null`).
- The natural-pixel value is shown next to the readout so editors can
  paste it elsewhere if needed.

## Saved value shape

```json
{
  "x": 812,
  "y": 547
}
```

Both are integers, in the source image's natural pixel space. Either
the entire object is set, or the field is `null`. There's no partial
state.

## Disabled state

If the source field is empty (no plan uploaded yet), the interface
shows:

> **Point Picker is disabled.** Upload a plan image and assign it to
> `app_config.festival_plan` to start placing points.

The field still exists; existing values are preserved. Once a plan is
set, the interface re-enables on the next load.

## Local development

`npm run dev` watches `src/` and rebuilds on change. Combine with
`npm run link` (Directus 11+) to symlink the extension into a running
local Directus instance during development.

```bash
npm run dev      # in this repo
npm run link     # asks for the path to your Directus install
```

## License

MIT — see [LICENSE](LICENSE).
