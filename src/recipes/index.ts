// Component recipes (DS-1), one module per component. `panda.config.ts` imports this map so the
// registry stays the single source, and a new agent can open one file per component instead of
// reading a 900-line config. docs/components.md documents the behaviour of each one.

export { button } from "./button.ts";
export { field } from "./field.ts";
export { link } from "./link.ts";
export { formField } from "./form-field.ts";
export { select } from "./select.ts";
export { checkbox } from "./checkbox.ts";
export { radio } from "./radio.ts";
export { table } from "./table.ts";
export { dialog } from "./dialog.ts";
export { alert } from "./alert.ts";
export { badge } from "./badge.ts";
export { tabs } from "./tabs.ts";
export { menu } from "./menu.ts";
export { tooltip } from "./tooltip.ts";
export { icon } from "./icon.ts";

import { button } from "./button.ts";
import { field } from "./field.ts";
import { link } from "./link.ts";
import { formField } from "./form-field.ts";
import { select } from "./select.ts";
import { checkbox } from "./checkbox.ts";
import { radio } from "./radio.ts";
import { table } from "./table.ts";
import { dialog } from "./dialog.ts";
import { alert } from "./alert.ts";
import { badge } from "./badge.ts";
import { tabs } from "./tabs.ts";
import { menu } from "./menu.ts";
import { tooltip } from "./tooltip.ts";
import { icon } from "./icon.ts";

export const recipes = {
  button,
  field,
  link,
  formField,
  select,
  checkbox,
  radio,
  table,
  dialog,
  alert,
  badge,
  tabs,
  menu,
  tooltip,
  icon,
};
