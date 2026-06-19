# Plan: Add `/themes` Slash Command (Extension with Live Preview)

## Summary

Create an extension that registers a `/themes` command. Uses `ctx.ui.custom()` with a `SelectList` component for live preview — arrow keys apply the theme in real-time, Enter persists, Escape restores original.

Test with themes from https://github.com/hasit/pi-community-themes

## Current State

- Extension API: `pi.registerCommand()` for slash commands
- `ctx.ui.custom(factory)` shows a custom component with keyboard focus
- `ctx.ui.setTheme(name)` applies a theme at runtime
- `ctx.ui.getAllThemes()` lists available themes
- `@earendil-works/pi-tui` exports `SelectList`, `Container`, `Component` for custom UI
- Settings file: `~/.pi/agent/settings.json`

## Implementation

### Create extension file

**File:** `packages/coding-agent/examples/extensions/themes.ts`

```ts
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

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  Container,
  type Component,
  type SelectList,
  type SelectListLayoutOptions,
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

    // Create SelectList
    this.selectList = new SelectList(items, 10, undefined, THEME_LAYOUT);

    // Preselect current theme
    const idx = themes.indexOf(currentTheme);
    if (idx !== -1) this.selectList.setSelectedIndex(idx);

    // Live preview on arrow key navigation
    this.selectList.onSelectionChange = (item) => {
      onPreview(item.value);
    };

    // Confirm selection
    this.selectList.onSelect = (item) => {
      onSelect(item.value);
    };

    // Cancel — restore original
    this.selectList.onCancel = () => {
      onCancel();
    };

    this.addChild(this.selectList);
  }

  getSelectList(): SelectList {
    return this.selectList;
  }

  getOriginalTheme(): string {
    return this.originalTheme;
  }
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("themes", {
    description: "Select and apply a theme (live preview)",
    getArgumentCompletions: (prefix) => {
      const themes = pi.getAllThemes();
      const filtered = themes.filter((t) => t.name.startsWith(prefix));
      return filtered.length > 0
        ? filtered.map((t) => ({ value: t.name, label: t.name }))
        : null;
    },
    handler: async (args, ctx) => {
      const themes = pi.getAllThemes();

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
      const themeNames = themes.map((t) => t.name);

      const selected = await ctx.ui.custom<string>((tui, _theme, _keybindings, done) => {
        const selector = new ThemeSelector(
          themeNames,
          currentTheme,
          // onPreview: arrow keys change selection
          (name) => {
            ctx.ui.setTheme(name);
          },
          // onSelect: Enter pressed
          (name) => {
            done(name);
          },
          // onCancel: Escape pressed
          () => {
            // Restore original theme
            ctx.ui.setTheme(currentTheme);
            done(undefined as unknown as string);
          },
        );
        return selector;
      });

      // If user selected (not cancelled)
      if (selected) {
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
```

## Files Created

| File | Description |
|------|-------------|
| `packages/coding-agent/examples/extensions/themes.ts` | Extension with live-preview `/themes` command |

## Testing

1. Clone community themes:
   ```bash
   mkdir -p ~/.pi/agent/themes
   cd ~/.pi/agent/themes
   git clone https://github.com/hasit/pi-community-themes.git
   ```

2. Run pi with extension:
   ```bash
   pi -e packages/coding-agent/examples/extensions/themes.ts
   ```

3. `/themes` — selector opens, arrow through themes → live preview on each change
4. Enter — persists to `~/.pi/agent/settings.json`
5. Escape — restores original theme
6. `/themes dracula` — direct apply by name
7. Restart pi — theme persists

## Success Criteria

- `/themes` opens a SelectList dropdown
- Arrow keys apply theme live (onSelectionChange → setTheme)
- Enter persists selection to settings.json
- Escape restores original theme
- `/themes <name>` applies directly
- Theme persists across restarts
- Works with pi-community-themes
