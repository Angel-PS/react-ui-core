# @angelps/react-ui-core

Librería de componentes React reutilizables, construida con TypeScript y Tailwind CSS.

## Requisitos

- React >= 17
- react-dom >= 17

## Instalación

```bash
npm install @angelps/react-ui-core
```

## Configuración de estilos

Importa los estilos globales una sola vez en el punto de entrada de tu aplicación:

```tsx
import '@angelps/react-ui-core/styles';
```

`/styles` es el CSS ya compilado. Si tu app usa Tailwind v4 y quieres compartir los tokens (y que tus propias clases `bg-primary-blue-*` funcionen), importa el tema crudo y deja que tu Tailwind escanee el bundle de la librería:

```css
@import "tailwindcss";
@import "@angelps/react-ui-core/css";
@source "../node_modules/@angelps/react-ui-core/dist/**/*.js";
```

El modo oscuro se activa añadiendo la clase `dark` a `<html>`. Todo texto visible se puede traducir con la prop `labels` de cada componente (los valores por defecto están en inglés).

---

## Novedades en 0.8.0

Plano del salón. Se extrae de BluePOS (`components/ui/restaurant/floor-plan`) para que BluePOS y `reservas` usen el mismo componente.

**Componentes nuevos:**

- **`FloorPlan`**: pestañas de zona sobre un lienzo de mesas escalado. Modo `view` (clic y selección) y modo `edit` (arrastrar, redimensionar desde las esquinas y rotar con el asa). Ver [FloorPlan](#floorplan).
- **`FloorPlanCanvas`**, **`FloorPlanZoneTabs`** y **`FloorPlanLegend`**: las piezas por separado, para quien necesite otro orden en la pantalla.
- **`FloorPlanTableSwatch`**: una mesa en miniatura dibujada como en el plano, para la leyenda.
- **`useFloorPlanScale`**, **`floorPlanTones`** / **`getFloorPlanToneStyle`** (colores `fill`, `dot` y `pill` de cada tono, con su variante oscura) y **`getFloorPlanLook`** (las clases de una mesa según su tono, bloqueo y selección).
- Utilidades puras: las constantes del plano (`FLOOR_PLAN_WIDTH` 1000, `FLOOR_PLAN_HEIGHT` 700, `FLOOR_PLAN_GRID` 10, `FLOOR_PLAN_MIN_TABLE_SIZE` 40, `FLOOR_PLAN_DEFAULT_TABLE_SIZE` 80, `FLOOR_PLAN_DEFAULT_TABLE_SEATS` 4, `FLOOR_PLAN_NO_ZONE`), `snapToGrid`, `moveGeometry`, `resizeGeometry`, `rotateGeometry`, `filterTablesByZone`, `getTouchMinScale`, `toggleSelection`, `computeFloorPlanScale` y los tipos `FloorPlanTable`, `FloorPlanZone`, `FloorPlanGeometry`, `FloorPlanStatus`, `FloorPlanLock`.

**Diferencias con la copia de BluePOS** (para la migración):

- Las mesas usan `label`, `posX` y `posY` (los nombres del servidor), no `name`, `x` e `y`.
- El editor también se maneja con el teclado: flechas (Mayús: ×5), `R` / `Mayús+R` para rotar 15°, `Escape` para soltar la selección. Antes las mesas del editor no recibían el foco.
- Rotar ya no depende del inspector: la mesa seleccionada tiene un asa de rotación (pasos de 15°, libre con Mayús).
- Un arrastre se previsualiza dentro del componente: `onGeometryChange` llega en cada paso y `onGeometryCommit` una vez al soltar.
- `minScale`: por debajo, el plano deja de encogerse y se desplaza de lado.

**Tablas y buscador** (los pidió la consola DGII; nada cambia si no se usan):

- `Table`: `onRowOpen` abre el detalle de una fila (la primera columna pasa a ser un botón y el clic en el resto de la fila hace lo mismo), `selectedRowId` marca la fila abierta, `emptyState` sustituye al texto «sin registros» y `Column.node` dibuja contenido propio en una celda.
- `TableFreshnessBar`: `variant="inline"` deja sólo la marca de tiempo y un botón de icono, para ponerla al final de una barra con buscador o filtros.
- `Combobox`: `Option.description` muestra un segundo dato a la derecha (p. ej. el RNC) y también se busca por él.

---

## Novedades en 0.7.0

Accesibilidad y formularios. Nace de migrar `reservas-client` a la librería, y conserva los arreglos para móvil que esa app ya tenía.

**Componentes nuevos:**

- **`Combobox`**: autocompletado de formulario (ARIA combobox + listbox) con teclado, búsqueda local o en el servidor (`onSearch` con debounce, `isSearching`, scroll infinito) y `selectedOption` para editar un registro que no está en la página cargada. Controlado (`value`/`onChange`), para usarlo con `Controller` de react-hook-form. Los toques en móvil no le quitan el foco al campo antes de seleccionar, y el `blur` nunca borra el valor.
- **`PhoneInput`**: código de país + número en un solo valor (`"+18095551234"`). El label y el `ref` apuntan al campo visible. `parse` permite usar una librería de teléfonos.
- **`Textarea`**: campo de varias líneas con el mismo label, error, hint y estado de carga que `Input`.

**Mejoras de accesibilidad:**

- `MultiSelect`: las opciones se eligen con el teclado (flechas + Enter; Escape y Tab cierran y devuelven el foco), `listbox`/`option` y `aria-required`. El espacio se sigue escribiendo en el buscador.
- `Table`: la columna de acciones tiene encabezado; el botón ⋮ tiene nombre y estado; el menú es un `menu` navegable con flechas que recibe y devuelve el foco; el botón de expandir expone su estado; las iniciales del avatar son decorativas; el área con scroll es una región con nombre (`labels.region`) que se recorre con el teclado. Los estados traducidos con `labels.status` conservan sus mayúsculas.
- `Pagination`: es un `nav` con nombre (`labels.pagination`) y acepta `isLoading`, que `Table` le pasa mientras carga.
- `MaintenanceLayout`: `labels.search`, `labels.clearSearch` y `labels.confirmDelete.close` (antes no se podían traducir). `SearchInput` acepta `ariaLabel`.
- `Button`: `loadingLabel` anuncia el estado de carga a los lectores de pantalla. `FormActions`, `ConfirmDialog` y `MaintenanceLayout` (`labels.confirmDelete.loading`) lo reenvían.
- `Select`: `aria-required`. `Input` con `mask`: `autoComplete` se puede sobreescribir. `ConfirmDialog`: el botón de cerrar muestra el foco.
- `Modal`: tamaño `sm` y `panelClassName` para anchos fuera de la escala.
- `MultiSelect` usa la rampa de marca (`primary-blue-*`) en vez de azules fijos, y su label y su error son iguales a los de `Input`.
- `Button` `cancel`: `red-600` (4.8:1 con el texto blanco; `red-500` daba 3.8:1). El botón de quitar de `MultiSelect` mide 24 px.
- Contraste: los textos secundarios y los botones de icono en `gray-400` (2.6:1) pasan a `gray-500` (4.8:1), y en oscuro de `slate-500` a `slate-400`.
- Los exports `./css` y `./styles` declaran la condición `style`: sin ella Tailwind 4.2 no los resolvía con `@import`.
- `Button`: `toolbar-button`, `active-filter` e `inactive-filter` muestran el foco del teclado.
- `Sidebar`: su navegación tiene nombre (`labels.navigation`), porque la barra superior es otra.
- Los botones de cerrar de `Modal` y `ModalHeader` miden 44 px, también en el teléfono, y un título largo ya no los encoge.
- En los modos de alto contraste (`forced-colors`) el foco del teclado se ve: los anillos son sombras y ahí desaparecen.

**Para listas con detalle:**

- `Modal`: `placement="end"` lo convierte en un panel lateral a todo el alto (pantalla completa en el teléfono), y `footer` es una zona fija bajo el contenido. `fallbackFocusRef` recibe el foco al cerrar si lo que abrió el diálogo ya no está.
- `Button` `stretched`: el texto de una fila que, al pulsarlo, la abre; toda la fila es el área de pulsación.
- `EmptyState` `size="lg"` y `ErrorState` `title`, para cuando ocupan el contenido principal de una pantalla.

**Correcciones:**

- `AppLayout`: las páginas largas dejaban un espacio en blanco debajo de la app. Las etiquetas ocultas (`sr-only`) se salían del área con scroll y estiraban el documento; `<main>` y el contenido del `Modal` ahora las contienen. Si tu app lo evitaba con `overflow: hidden` en el `body`, ya puedes quitarlo.
- `AppLayout`: al cambiar `contentKey` el contenido vuelve arriba; antes una página podía abrirse a medio recorrer.
- `AppLayout` y `Sidebar` usan `dvh`: en el teléfono la parte de abajo quedaba detrás de la barra del navegador.
- `Modal`: al cerrarse dos diálogos a la vez, el scroll de la página quedaba bloqueado.
- `Modal`: al cerrarse, el foco vuelve a quien lo abrió también cuando un campo con `autoFocus` lo había tomado (y en `StrictMode`).

**Cambios de comportamiento (revisa al actualizar):**

1. **`MultiSelect`**: el disparador pasa de `role="button"` a `role="combobox"` (`aria-required` y `aria-invalid` no son válidos en un botón). Los tests que lo buscaban con `getByRole("button", { name })` deben usar `"combobox"`.
2. **`Table`**: los elementos del menú de fila son `role="menuitem"`. El nombre accesible de un encabezado ordenable empieza por el texto de la columna (`"Nombre: Sort ascending"`): antes todas se anunciaban igual. El menú ya no suma el scroll de la página a su posición.
3. **Listas dentro de un `Modal`**: las de `Combobox`, `MultiSelect` y el menú de `Table` se montan dentro del diálogo, porque `aria-modal` oculta lo que queda fuera.
4. **`animate-fadeIn` / `animate-scaleIn`** ya no dejan un `transform` aplicado al terminar: convertía al `Modal` en contenedor de sus descendientes `position: fixed`.

---

## Novedades en 0.6.0

Sincroniza la librería con las mejoras que `bluepos-client` hizo a sus copias locales y añade componentes nuevos.

**Componentes nuevos:** `SectionHeading`, `FormActions`, `ModalHeader`, `CurrencyInput`, `ColorInput`, `TagInput`, `EmptyState`, `ErrorState`, `Card` + `SettingRow`, `Switch`, `Tabs` + `TabPanel`, `ErrorBoundary` (también como `errorBoundary`/`contentKey` en `AppLayout`), `Sparkline`, `Trend`, `CompanySwitcherDialog`. Hooks nuevos: `useDialogA11y`, `useGlobalHotkey`, `useReducedMotion`. Utilidades nuevas: `normalize`, `formatCompact`, `formatDateIntl`, `formatDateRangeIntl`, `defaultHiddenAccessors`, `resolveHiddenAccessors`, `pickHorizontalAnchor`/`horizontalAnchorFor`/`fixedPopoverPosition`. Clases CSS nuevas: `surface-card`, `surface-card-interactive`, `surface-inset`, `text-2xs`.

**Mejoras en componentes existentes (resumen):** variantes de `Button` (`segment-*`, `segment-brand-*`, `link`, `chip`, `fab`) y `ref`; `Input`/`Select` con `hint`, `aria-invalid`/`aria-describedby` y label asociado al control; `Input` con `digitsOnly`; `InputCheckbox` con `indeterminate`/`compact`; columnas `defaultHidden`, `adornment` en celdas de estado, `subValue` en celdas simples y `timeZone` en `Table`; paneles de `ColumnManager`/filtros que se voltean para no quedar recortados; etiquetas traducibles de paginación, filtros y columnas a través de `MaintenanceLayout`; `loading` en `Sidebar`, `CompanySwitcher` y `UserMenu`; `tone` en las notificaciones; búsqueda sin acentos en `CommandPalette`; estados genéricos nuevos en `statusStyles` y `getStatusStyle(status, overrides)`.

**Cambios de comportamiento (revisa al actualizar):**

1. **`Modal` se renderiza en un portal** dentro de `document.body`. Los tests que buscaban el contenido con `container.querySelector` deben usar `screen`/`document`, y el CSS que dependía de un ancestro ya no aplica. El panel es el elemento `role="dialog"` (conserva la clase `animate-scaleIn`).
2. **Cierre del `Modal`:** se cierra con un `mousedown` del botón izquierdo sobre el fondo (arrastrar una selección de texto fuera del panel ya no lo cierra). `Escape` cierra solo el diálogo superior y, por defecto, solo si `canClose && hideOnClickOutside`; usa `closeOnEscape` para cambiarlo. `ConfirmDialog` ya no se cierra con `Escape` mientras `isLoading`.
3. **`Input`/`Select` siempre ponen un `id`** en el control (`id ?? name`): dos campos con el mismo `name` en una página tendrán ids duplicados — pasa `id` explícito en ese caso.
4. **Números en `Input`:** solo se quitan los ceros a la izquierda redundantes (`0`, `0.5`, `0.` se pueden escribir); `minValue` se aplica al salir del campo y un campo vacío se queda vacío. Los `onInput`/`onBlur`/`onFocus` del consumidor ya no reemplazan a los internos: se ejecutan después.
5. **Errores en línea:** el mensaje de error de `Input`/`Select`/`MultiSelect` va en el flujo normal con `role="alert"` (desde 0.5.1). Si tu app pintaba su propio error con `role="alert"`, quítalo para no anunciarlo dos veces.
6. **Columnas:** `applyColumnPrefs` oculta las columnas `defaultHidden` aunque no haya preferencia guardada, y `MaintenanceLayout` aplica preferencias siempre que haya `tableKey`.
7. **`Pagination`:** las opciones por defecto son `[10, 25, 50, 100, 200]` y un tamaño fuera de la lista aparece como opción propia.
8. **Barra de filtros:** los filtros en línea quedan a la izquierda y el botón "Filters" a la derecha (`ml-auto`), en vez de repartirse con `justify-between`.
9. **`MultiSelect`:** los textos por defecto pasan a inglés (`"3 selected"`); pasa `labels` para otro idioma.
10. **`CompanySwitcher`:** sin compañía activa muestra `labels.noCompany` en vez de "-", y permite elegir aunque solo haya una compañía. **`NewActionMenu`** no se pinta si todos sus grupos están vacíos.

**Notas de los componentes nuevos:**

- `CurrencyInput.onChange` recibe `number | null`: borrar el campo envía `null` y el campo vacío se queda vacío al salir (no se inventa `0.00`). Al salir del campo se envía el valor redondeado a `decimals` (y subido a `minValue`) si cambió, de modo que el formulario siempre tiene lo que se ve. `NaN` se pinta como vacío.
- `Card`, `SettingRow` y `EmptyState` se pintan con los tokens semánticos (`bg-card`, `border-border`, `text-muted-foreground`, `bg-muted`), así que una app que re-tematiza esos tokens re-tematiza también estos componentes. `Card` tiene `action` (slot a la derecha del header) y `variant="compact"` (tarjeta de dashboard); `EmptyState`/`ErrorState` tienen `variant="plain"` para usarse dentro de una tarjeta, y `ErrorState.onRetry` es opcional.
- `FormActions` acepta `submitDisabled`, `cancelDisabled`, `cancelVariant` y `submitLabel`. `Trend` acepta `labels.noBaseline` (texto para lectores de pantalla del "—") y `tone="inherit"` para chips sobre superficies de marca. `TagInput` reenvía `ref` y acepta `onBlur` (integración con react-hook-form).

---

## Componentes

### Input

Campo de texto con soporte para label, error, prefijo, tamaños y estado de carga.

```tsx
import { Input } from '@angelps/react-ui-core';

<Input
  name="email"
  label="Correo electrónico"
  placeholder="correo@ejemplo.com"
/>
```

#### Props

| Prop          | Tipo                    | Por defecto | Descripción                                     |
|---------------|-------------------------|-------------|-------------------------------------------------|
| `label`       | `string`                | —           | Etiqueta visible sobre el campo                 |
| `error`       | `string \| null`        | —           | Mensaje de error (pone borde rojo)              |
| `loading`     | `boolean`               | `false`     | Muestra un skeleton en lugar del input          |
| `required`    | `boolean`               | `false`     | Muestra asterisco rojo junto al label           |
| `size`        | `"sm" \| "md" \| "lg"` | `"md"`      | Tamaño del campo                                |
| `prefix`      | `string`                | —           | Texto prefijo dentro del input (ej. `"$"`)      |
| `prefixColor` | `string`                | —           | Color CSS para el texto del prefijo             |
| `maxLength`   | `number`                | —           | Límite de caracteres (se aplica en tiempo real) |
| `maxValue`    | `number`                | —           | Valor máximo para inputs de tipo `number`       |
| `minValue`    | `number`                | —           | Valor mínimo para inputs de tipo `number`       |
| `...rest`     | `InputHTMLAttributes`   | —           | Todos los atributos nativos de `<input>`        |

#### Ejemplos

```tsx
// Con error
<Input name="nombre" label="Nombre" error="Este campo es obligatorio" />

// Con prefijo y tipo número
<Input name="precio" label="Precio" type="number" prefix="$" maxValue={9999} />

// Con tamaño pequeño y estado deshabilitado
<Input name="ref" label="Referencia" size="sm" disabled />

// Con skeleton de carga
<Input name="desc" label="Descripción" loading />
```

---

### MultiSelect

Selector múltiple con búsqueda, tags removibles y portal.

```tsx
import { MultiSelect } from '@angelps/react-ui-core';

const options = [
  { label: 'React', value: 'react' },
  { label: 'Vue', value: 'vue' },
  { label: 'Angular', value: 'angular' },
];

<MultiSelect
  label="Frameworks"
  options={options}
  value={selected}
  onChange={(e) => setSelected(e.target.value)}
/>
```

#### Props

| Prop                 | Tipo                                       | Por defecto             | Descripción                                           |
|----------------------|--------------------------------------------|-------------------------|-------------------------------------------------------|
| `label`              | `string`                                   | —                       | Etiqueta visible sobre el selector (**requerido**)    |
| `name`               | `string`                                   | —                       | Nombre del campo (se incluye en el evento onChange)   |
| `options`            | `Option[]`                                 | `[]`                    | Lista de opciones disponibles                         |
| `value`              | `(string \| number)[]`                     | `[]`                    | Valores seleccionados (modo controlado)               |
| `onChange`           | `(e: { target: { name?, value[] } }) => void` | —                    | Callback cuando cambia la selección                   |
| `error`              | `string \| null`                           | `null`                  | Mensaje de error                                      |
| `loading`            | `boolean`                                  | `false`                 | Muestra un skeleton                                   |
| `placeholder`        | `string`                                   | `labels.placeholder`    | Texto cuando no hay selección                         |
| `labels`             | `Partial<MultiSelectLabels>`               | inglés                  | Textos (`placeholder`, `search`, `noOptions`, `noResults`, `selectedCount(n)`, `removeItem(label)`) |
| `disabled`           | `boolean`                                  | `false`                 | Deshabilita el selector                               |
| `required`           | `boolean`                                  | `false`                 | Muestra asterisco rojo junto al label                 |
| `color`              | `string`                                   | —                       | Color CSS para el indicador de punto junto al label   |
| `maxSelectedDisplay` | `number`                                   | `3`                     | Máximo de tags visibles antes de mostrar contador     |
| `className`          | `string`                                   | `""`                    | Clases extra para el trigger                          |

#### Tipo `Option`

```ts
interface Option {
  label: string;
  value: string | number;
  selected?: boolean;
  data?: unknown;    // payload adicional que puedes guardar
}
```

#### Ejemplos

```tsx
// Modo controlado
const [frameworks, setFrameworks] = useState<(string | number)[]>([]);

<MultiSelect
  label="Frameworks"
  name="frameworks"
  options={options}
  value={frameworks}
  onChange={(e) => setFrameworks(e.target.value)}
/>

// Con error y campo requerido
<MultiSelect
  label="Categorías"
  options={options}
  value={[]}
  required
  error="Selecciona al menos una categoría"
/>

// Con indicador de color y límite de tags visibles
<MultiSelect
  label="Etiquetas"
  options={options}
  value={['react', 'vue', 'angular', 'svelte']}
  color="#6366f1"
  maxSelectedDisplay={2}
/>
```

---

### Modal

Ventana modal con fondo difuminado, soporte para cerrar con ESC, clic fuera o botón.

```tsx
import { Modal } from '@angelps/react-ui-core';

const [open, setOpen] = useState(false);

{open && (
  <Modal title="Confirmar acción" onHide={() => setOpen(false)}>
    <p>¿Estás seguro de que deseas continuar?</p>
    <button onClick={() => setOpen(false)}>Aceptar</button>
  </Modal>
)}
```

#### Props

| Prop                 | Tipo              | Por defecto | Descripción                                        |
|----------------------|-------------------|-------------|----------------------------------------------------|
| `children`           | `ReactNode`       | —           | Contenido del modal (**requerido**)                |
| `title`              | `string`          | —           | Título que aparece en el header                    |
| `onHide`             | `() => void`      | —           | Callback para cerrar el modal                      |
| `hideOnClickOutside` | `boolean`         | `true`      | Cierra el modal al presionar sobre el fondo        |
| `canClose`           | `boolean`         | `true`      | Muestra el botón "×" en el header                  |
| `closeOnEscape`      | `boolean`         | `canClose && hideOnClickOutside` | Cierra con `Escape` (solo el diálogo superior) |
| `ariaLabel`          | `string`          | —           | Nombre accesible cuando no hay `title` (p. ej. con `headerContent`) |
| `ariaDescribedBy`    | `string`          | —           | Id del elemento que describe el diálogo            |
| `headerContent`      | `ReactNode`       | —           | Header propio (p. ej. `<ModalHeader>`) en lugar del título |
| `footer`             | `ReactNode`       | —           | Zona fija bajo el contenido (acciones)             |
| `size`               | `"sm"` … `"2xl"`  | `"md"`      | Ancho del diálogo                                  |
| `placement`          | `"center" \| "end"` | `"center"` | `end`: panel lateral a todo el alto; en el teléfono, pantalla completa |
| `fallbackFocusRef`   | `RefObject`       | —           | Recibe el foco al cerrar si lo que abrió el diálogo ya no está |
| `className` / `panelClassName` | `string` | —          | Clases del área de contenido / del panel           |
| `closeLabel` / `dialogLabel` | `string`  | `"Close"` / `"Dialog"` | Textos accesibles del botón × y del diálogo |

> El modal se renderiza en un portal en `document.body`, bloquea el scroll del body, atrapa el foco con `Tab` y lo devuelve al cerrar.

#### Ejemplos

```tsx
// Sin botón de cierre (el usuario debe confirmar una acción)
<Modal title="Acción requerida" onHide={handleHide} canClose={false}>
  <p>Debes completar el formulario para continuar.</p>
</Modal>

// Sin cerrar al hacer clic fuera
<Modal title="Datos importantes" onHide={handleHide} hideOnClickOutside={false}>
  <p>Lee esto antes de continuar.</p>
</Modal>

// Solo contenido, sin header
<Modal>
  <img src="/success.svg" alt="Éxito" />
  <p>Operación completada.</p>
</Modal>
```

---

### FloorPlan

Plano del salón de un restaurante: pestañas de zona y un lienzo con las mesas. Las coordenadas son **lógicas**, sobre un plano de 1000 × 700, y el lienzo las escala al ancho disponible, así que todos los dispositivos ven la misma distribución.

Es presentacional y controlado: el estado de cada mesa, sus bloqueos y su contenido extra llegan por funciones, y la selección, la zona y los cambios de geometría salen por callbacks. No traduce, no da formato a monedas ni a horas y no pide datos.

```tsx
import {
  FloorPlan,
  FloorPlanLegend,
  getTouchMinScale,
  type FloorPlanTable,
} from '@angelps/react-ui-core';

interface Mesa extends FloorPlanTable {
  estado: 'libre' | 'reservada';
  hora?: string;
  ocupada?: boolean;
}

<FloorPlanLegend items={[{ tone: 'success', label: 'Libre' }, { tone: 'info', label: 'Reservada' }]} />
<FloorPlan<Mesa>
  tables={mesas}
  zones={zonas}
  activeZoneId={zona}
  onZoneChange={setZona}
  getStatus={(m) => (m.estado === 'libre' ? { tone: 'success', label: 'Libre' } : { tone: 'info', label: 'Reservada' })}
  renderMeta={(m) => m.hora}
  getLock={(m) => (m.ocupada ? { locked: true, reason: 'Ocupada a esta hora' } : null)}
  selectedIds={seleccion}
  onSelectionChange={setSeleccion}
  minScale={getTouchMinScale(mesas)}
  labels={{ allZones: 'Todas', noZone: 'Sin zona', seats: (n) => `${n} asientos` }}
/>
```

Una mesa (`FloorPlanTable`) tiene `id`, `label`, `seats`, `shape` (`"rect"` | `"round"`), `posX`, `posY`, `width`, `height`, `rotation` (grados) y `zoneId` (`string | null`). Puede tener más campos: el componente es genérico y te devuelve tu propio objeto en cada función.

#### Props

| Prop | Tipo | Por defecto | Descripción |
|------|------|-------------|-------------|
| `tables` | `T[]` | — | Todas las mesas; el plano filtra las de la zona activa (**requerido**) |
| `zones` | `FloorPlanZone[]` | `[]` | `{ id, name }`. Con zonas se muestran las pestañas |
| `activeZoneId` / `onZoneChange` | `string \| null` | interno, `null` | `null` = todas; `FLOOR_PLAN_NO_ZONE` = mesas sin zona (o con una zona que ya no existe) |
| `showZoneTabs` | `boolean` | `zones.length > 0` | Mostrar las pestañas de zona |
| `mode` | `"view" \| "edit"` | `"view"` | `view`: clic y selección. `edit`: mover, redimensionar y rotar |
| `getStatus` | `(t) => { tone, label? }` | `neutral` | Color (`neutral`, `success`, `warning`, `danger`, `info`, `muted`) y texto para lectores de pantalla |
| `renderMeta` | `(t, size) => ReactNode` | — | Contenido bajo los asientos (hora, total...). Solo si la mesa mide al menos `metaMinSize` px |
| `getLock` | `(t) => { locked, reason?, selectable? }` | — | Una mesa bloqueada no se selecciona ni se mueve y dice por qué. `selectable: true` la deja seleccionable |
| `renderBadge` | `(t, size) => ReactNode` | — | Una marca sobre el borde inferior de la mesa (BluePOS: "Reservada · 8:00 p. m."), derecha aunque la mesa esté girada y en mesas de cualquier tamaño. Es parte del botón (tocarla toca la mesa) y no la leen los lectores de pantalla: dígalo también en el nombre de la mesa (`getStatus`) |
| `selectionStyle` | `"ring" \| "check"` | `"ring"` | `ring`: un anillo de la marca sobre los colores del estado. `check`: el relleno y el borde de la marca, con un check en la esquina (para elegir mesas) |
| `lockedStyle` | `"dim" \| "hatch"` | `"dim"` | `dim`: atenuada. `hatch`: borde discontinuo y rayas, con el texto a contraste completo (para leer hasta cuándo está ocupada) |
| `selectedIds` / `onSelectionChange` | `string[]` | interno | Selección controlada |
| `selectionMode` | `"single" \| "multiple"` | `"single"` | En `view`. Un segundo clic quita la selección |
| `onTableClick` | `(t) => void` | — | Clic, Enter o Espacio en una mesa no bloqueada |
| `onGeometryChange` | `(id, geometry) => void` | — | `edit`: cada paso de un arrastre (vista previa) |
| `onGeometryCommit` | `(id, geometry) => void` | — | `edit`: la geometría final al soltar, y tras cada tecla |
| `minScale` | `number` | `0` | Escala mínima; por debajo el plano se desplaza de lado. `getTouchMinScale(tables)` deja la mesa más pequeña en 44 px |
| `metaMinSize` | `number` | `76` | Tamaño mínimo (px) para `renderMeta` y el motivo del bloqueo |
| `showLockReason` | `boolean` | `true` | Escribir el motivo del bloqueo dentro de la mesa |
| `emptyState` | `ReactNode` | `labels.empty` | Contenido cuando no hay mesas (`null`: nada) |
| `labels` | `Partial<FloorPlanLabels>` | inglés | `region`, `zones`, `allZones`, `noZone`, `empty`, `seats(n)`, `locked`, `tableName(parts)`, `editHint`, `moved(label, g)`, `rotated(label, deg)` |
| `className` / `canvasClassName` | `string` | — | Clases del contenedor / del lienzo |

`geometry` es `{ posX, posY, width, height, rotation }` en unidades lógicas, ya ajustado a la rejilla de 10 y dentro del plano.

#### Leyenda

`FloorPlanLegend` dibuja un punto del color de cada `tone`. Un elemento con `swatch` dibuja eso en su lugar: `FloorPlanTableSwatch` es una mesa en miniatura con las mismas clases que el plano (`tone`, `selected`, `locked`, `selectionStyle`, `lockedStyle`, `shape`), o la misma marca que pinta `renderBadge`.

```tsx
<FloorPlanLegend
  items={[
    { label: 'Libre', swatch: <FloorPlanTableSwatch /> },
    { label: 'Elegida', swatch: <FloorPlanTableSwatch selected selectionStyle="check" /> },
    { label: 'Ocupada a esa hora', swatch: <FloorPlanTableSwatch tone="muted" locked lockedStyle="hatch" /> },
  ]}
/>
```

`getFloorPlanLook({ tone, isSelected, isLocked, selectionStyle, lockedStyle })` devuelve esas clases para dibujar una mesa en otro sitio.

#### Teclado y accesibilidad

- Cada mesa es un botón con nombre: mesa, asientos, estado y motivo del bloqueo (`labels.tableName` para cambiar el orden). `renderMeta` es su descripción. La seleccionada lleva `aria-pressed`; la bloqueada, `aria-disabled`.
- En `edit`: flechas mueven 10 unidades (Mayús: 50), `R` / `Mayús+R` rotan 15°, `Escape` quita la selección. Cada cambio se anuncia en una región `status`.
- El lienzo es una región con nombre (`labels.region`); cuando se desplaza de lado, también se recorre con el teclado.
- Las transiciones se desactivan con `prefers-reduced-motion`.

---

## Storybook

Para explorar los componentes de forma interactiva:

```bash
npm run storybook
```

Accede a `http://localhost:6006` en tu navegador.

## Tests

Los tests corren a través de Vitest con Storybook como fuente de pruebas:

```bash
npx vitest
```

## Build

```bash
npm run build
```

Genera los archivos en `dist/`:

| Archivo              | Formato  |
|----------------------|----------|
| `ui-core.es.js`      | ESModule |
| `ui-core.cjs.js`     | CommonJS |
| `style.css`          | CSS      |
| `index.d.ts`         | Tipos TS |
