/**
 * Themes Extension
 *
 * Provides a /themes command with a live-preview theme selector.
 * Arrow keys apply themes in real-time, Enter persists, Escape restores.
 *
 * Usage:
 *   pi -e examples/extensions/themes.ts
 *   Or copy to ~/.pi/agent/extensions/ for auto-discovery
 */

import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  Container,
  SelectList,
  type SelectListLayoutOptions,
  type SelectListTheme,
} from "@earendil-works/pi-tui";

const THEME_LAYOUT: SelectListLayoutOptions = {
  minPrimaryColumnWidth: 12,
  maxPrimaryColumnWidth: 32,
};

function getSettingsPath(): string {
  const envDir = process.env.PI_CODING_AGENT_DIR;
  const home = process.env.HOME || process.env.USERPROFILE || "";
  const agentDir = envDir || join(home, ".pi", "agent");
  return join(agentDir, "settings.json");
}

async function readSettings(): Promise<Record<string, unknown>> {
  try {
    const raw = await readFile(getSettingsPath(), "utf-8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function writeSettings(settings: Record<string, unknown>): Promise<void> {
  await writeFile(getSettingsPath(), JSON.stringify(settings, null, 2) + "\n", "utf-8");
}

/**
 * Theme selector component with live preview.
 * Arrow keys trigger onPreview, Enter selects, Escape cancels.
 */
class ThemeSelector extends Container {
  private selectList: SelectList;
  private originalTheme: string;

  constructor(
    themes: string[],
    currentTheme: string,
    onPreview: (name: string) => void,
    onSelect: (name: string) => void,
    onCancel: () => void,
  ) {
    super();
    this.originalTheme = currentTheme;

    // Build select items
    const items = themes.map((name) => ({
      value: name,
      label: name,
      description: name === currentTheme ? "(current)" : undefined,
    }));

    // Create SelectList with theme styling
    const selectTheme: SelectListTheme = {
      selectedPrefix: (t) => t,
      selectedText: (t) => t,
      description: (t) => t,
      scrollInfo: (t) => t,
      noMatch: (t) => t,
    };
    this.selectList = new SelectList(items, 10, selectTheme, THEME_LAYOUT);

    // Preselect current theme
    const idx = themes.indexOf(currentTheme);
    if (idx !== -1) this.selectList.setSelectedIndex(idx);

    // Live preview on arrow key navigation
    this.selectList.onSelectionChange = (item) => {
      log(`SelectList.onSelectionChange: "${item.value}"`);
      onPreview(item.value);
    };

    // Confirm selection
    this.selectList.onSelect = (item) => {
      log(`SelectList.onSelect: "${item.value}"`);
      onSelect(item.value);
    };

    // Cancel — restore original
    this.selectList.onCancel = () => {
      log("SelectList.onCancel called");
      onCancel();
    };

    this.addChild(this.selectList);
    log(`ThemeSelector created with ${themes.length} themes, current: "${currentTheme}"`);
  }

  getSelectList(): SelectList {
    return this.selectList;
  }

  getOriginalTheme(): string {
    return this.originalTheme;
  }
}

import { appendFile } from "node:fs/promises";
import { join } from "node:path";

const LOG_PATH = join(process.env.HOME || "/tmp", ".pi", "themes-debug.log");

async function log(msg: string): Promise<void> {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  await appendFile(LOG_PATH, line).catch(() => {});
}

export default function (pi: ExtensionAPI) {
  log("Extension loaded");

  pi.registerCommand("themes", {
    description: "Select and apply a theme (live preview)",
    getArgumentCompletions: (prefix) => {
      log(`getArgumentCompletions called with prefix: "${prefix}"`);
      return null;
    },
    handler: async (args, ctx) => {
      log(`handler invoked with args: "${args}"`);
      const themes = ctx.ui.getAllThemes();
      log(`found ${themes.length} themes: ${themes.map(t => t.name).join(", ")}`);

      // Direct apply: /themes <name>
      const directName = args.trim();
      if (directName) {
        const match = themes.find((t) => t.name === directName);
        if (match) {
          const result = ctx.ui.setTheme(match.name);
          if (result.success) {
            const settings = await readSettings();
            settings.theme = match.name;
            await writeSettings(settings);
            ctx.ui.notify(`Theme: ${match.name}`, "info");
          } else {
            ctx.ui.notify(`Failed: ${result.error}`, "error");
          }
        } else {
          ctx.ui.notify(`Theme "${directName}" not found`, "error");
        }
        return;
      }

      // Open custom selector with live preview
      const currentTheme = ((await readSettings()).theme as string) || "dark";
      log(`current theme from settings: "${currentTheme}"`);
      const themeNames = themes.map((t) => t.name);
      log(`opening custom selector with ${themeNames.length} themes`);

      const selected = await ctx.ui.custom<string>((tui, _theme, _keybindings, done) => {
        log("custom factory called, creating ThemeSelector");
        const selector = new ThemeSelector(
          themeNames,
          currentTheme,
          // onPreview: arrow keys change selection
          (name) => {
            log(`onPreview called: "${name}"`);
            ctx.ui.setTheme(name);
          },
          // onSelect: Enter pressed
          (name) => {
            log(`onSelect called: "${name}"`);
            done(name);
          },
          // onCancel: Escape pressed
          () => {
            log("onCancel called, restoring original theme");
            ctx.ui.setTheme(currentTheme);
            done(undefined as unknown as string);
          },
        );
        // Return object that explicitly wires handleInput to SelectList
        return {
          render: (w) => selector.render(w),
          invalidate: () => selector.invalidate(),
          handleInput: (data) => {
            log(`handleInput forwarding to SelectList: ${JSON.stringify(data)}`);
            selector.getSelectList().handleInput(data);
          },
        };
      });

      log(`custom selector returned: ${selected === undefined ? "undefined (cancelled)" : `"${selected}"`}`);

      // If user selected (not cancelled)
      if (selected) {
        log(`applying theme: "${selected}"`);
        const result = ctx.ui.setTheme(selected);
        if (result.success) {
          const settings = await readSettings();
          settings.theme = selected;
          await writeSettings(settings);
          ctx.ui.notify(`Theme: ${selected}`, "info");
        } else {
          ctx.ui.notify(`Failed: ${result.error}`, "error");
        }
      }
    },
  });
}
