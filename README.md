# pi-themes

A [pi](https://pi.dev) extension for live-preview theme selection.

```
→ dark                  (current)
  dracula
  gruvbox-dark-hard
  gruvbox-dark-medium
  gruvbox-dark-soft
  (5/18)
```

## Install

```bash
# Install the extension
just install

# Install 16 community themes
just install-themes
```

Or manually:

```bash
mkdir -p ~/.pi/agent/extensions
cp packages/coding-agent/examples/extensions/themes.ts ~/.pi/agent/extensions/
```

## Usage

Open pi and type `/themes`:

- **Arrow keys** — preview themes live
- **Enter** — apply and persist
- **Escape** — cancel, restore original

Or apply directly: `/themes dracula`

## Community Themes

Includes 16 themes from [pi-community-themes](https://github.com/hasit/pi-community-themes):

atom-one-dark, atom-one-light, catppuccin-frappe, catppuccin-latte, catppuccin-macchiato, catppuccin-mocha, dracula, gruvbox-dark-hard, gruvbox-dark-medium, gruvbox-dark-soft, gruvbox-light-hard, gruvbox-light-medium, gruvbox-light-soft, nord, solarized-dark, solarized-light

## License

MIT
