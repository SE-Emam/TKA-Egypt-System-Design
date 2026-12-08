// DS-11: the UI SDK skills are vendored with their licence and attribution, and the TKA layer that
// overrides them points at this system instead of letting an agent invent a palette.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(new URL(path, root))).digest("hex");

const VENDORED = [
  {
    dir: "skills/frontend-design",
    commit: "c82f95bc9d46711013adb11f692bcd915f559ce0",
    // Recorded so a local edit to a vendored file fails loudly instead of drifting under an
    // Apache-2.0 attribution that no longer describes it.
    skillHash: "d91970639e9f5c37682ac7ab60094d35f1c7c1f38d731bd56396563aee10c1d3",
  },
  {
    dir: "skills/web-artifacts-builder",
    commit: "c82f95bc9d46711013adb11f692bcd915f559ce0",
    skillHash: "81c5002c6643b0de7b8710b00e7a9038daa6fb9b68d59870ee6adb12da8d10f8",
  },
];

test("vendored UI skills ship with their licence, attribution and unmodified content", () => {
  for (const skill of VENDORED) {
    for (const file of ["SKILL.md", "LICENSE.txt", "ATTRIBUTION.md"]) {
      assert.ok(existsSync(new URL(skill.dir + "/" + file, root)), skill.dir + " is missing " + file);
    }
    const licence = read(skill.dir + "/LICENSE.txt");
    assert.match(licence, /Apache License/);
    assert.match(licence, /Version 2\.0/);
    const attribution = read(skill.dir + "/ATTRIBUTION.md");
    assert.match(attribution, /github\.com\/anthropics\/skills/);
    assert.ok(attribution.includes(skill.commit), skill.dir + " attribution must record the upstream commit");
    assert.match(attribution, /Apache-2\.0/);
    assert.equal(sha256(skill.dir + "/SKILL.md"), skill.skillHash, skill.dir + "/SKILL.md was edited after vendoring");
  }
  assert.ok(existsSync(new URL("skills/web-artifacts-builder/scripts/init-artifact.sh", root)), "the artifact scripts must ship with the skill");
  // The component tarball ships inside the vendored skill. It is the upstream file, byte for byte -
  // pinned here so a local repack cannot slip in under the Apache-2.0 attribution.
  assert.equal(
    createHash("sha256").update(readFileSync(new URL("skills/web-artifacts-builder/scripts/shadcn-components.tar.gz", root))).digest("hex"),
    "1296f069e825de7933de7e8ac63672495cacce3f88f2dc45554dbcddbcbca60f",
    "the vendored shadcn component tarball is not the upstream file",
  );
});

test("the TKA UI skill overrides the upstream skills with this system's values", () => {
  const skill = read("skills/tka-ui/SKILL.md");
  // The agent must be sent to the system, not to its own palette.
  assert.match(skill, /tokens\.json/, "the TKA UI skill must name tokens.json as the only colour source");
  assert.match(skill, /src\/recipes\//, "the TKA UI skill must send the agent to the recipes");
  assert.match(skill, /#0846ED/);
  assert.match(skill, /#FEB700/);
  assert.match(skill, /RTL-first/);
  assert.match(skill, /Readex Pro/);
  assert.match(skill, /docs\/anti-ai-slop\.md/);
  assert.match(skill, /docs\/components\.md/);
  // Precedence has to be stated, not implied.
  assert.match(skill, /TKA wins/i);
  // Every recipe the system ships is named, so a new agent can find it.
  for (const recipe of ["button", "field", "link", "formField", "select", "checkbox", "radio", "table", "dialog", "alert", "badge", "tabs", "menu", "tooltip", "icon"]) {
    assert.ok(skill.includes(recipe), "the TKA UI skill does not name the " + recipe + " recipe");
  }
});

test("the TKA UI skill carries the UI behaviours section, sourced from the system", () => {
  const skill = read("skills/tka-ui/SKILL.md");
  assert.match(skill, /^## UI behaviours$/m, "the behaviours section is missing");
  const behaviours = skill.slice(skill.indexOf("## UI behaviours"), skill.indexOf("## Required first steps"));
  for (const heading of ["### States", "### Keyboard", "### Focus ring", "### Motion", "### Feedback"]) {
    assert.ok(behaviours.includes(heading), "the behaviours section is missing " + heading);
  }
  assert.match(behaviours, /_hover/);
  assert.match(behaviours, /_active/);
  assert.match(behaviours, /_focusVisible/);
  assert.match(behaviours, /_disabled/);
  assert.match(behaviours, /3px/);
  assert.match(behaviours, /4px/);
  assert.match(behaviours, /Escape/);
  assert.match(behaviours, /focus trap/i);
  assert.match(behaviours, /tab order|Tab order/);
  assert.match(behaviours, /docs\/components\.md/, "keyboard behaviour must point at docs/components.md");
  assert.match(behaviours, /src\/recipes\/<component>\.ts/, "states must point at the recipe files");
  assert.match(behaviours, /loading/i);
  assert.match(behaviours, /empty/i);
  assert.match(behaviours, /error/i);
  assert.match(behaviours, /motion/i);
  assert.match(behaviours, /_motionReduce/);
});

test("the agent skill doc links every UI skill and keeps the design-system skill aligned", () => {
  const agentSkill = read("docs/agent-skill.md");
  for (const link of ["skills/tka-design-system/SKILL.md", "skills/tka-ui/SKILL.md", "skills/frontend-design/SKILL.md", "skills/web-artifacts-builder/SKILL.md"]) {
    assert.ok(agentSkill.includes(link), "docs/agent-skill.md does not link " + link);
  }
  const designSkill = read("skills/tka-design-system/SKILL.md");
  assert.ok(designSkill.includes("tka-ui/SKILL.md"), "the design-system skill must point at the TKA UI skill");
});
