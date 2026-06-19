# Pi Themes Extension

# Install the themes extension to pi's global extensions directory (idempotent)
install:
    @mkdir -p ~/.pi/agent/extensions
    @cp -f packages/coding-agent/examples/extensions/themes.ts ~/.pi/agent/extensions/themes.ts
    @echo "✓ themes.ts installed to ~/.pi/agent/extensions/"

# Install community themes from pi-community-themes repo (idempotent)
install-themes:
    @mkdir -p ~/.pi/agent/themes
    @if [ ! -d ~/.pi/agent/themes/pi-community-themes ]; then \
        git clone --depth 1 https://github.com/hasit/pi-community-themes.git ~/.pi/agent/themes/pi-community-themes; \
    else \
        git -C ~/.pi/agent/themes/pi-community-themes pull --quiet; \
    fi
    @cp -f ~/.pi/agent/themes/pi-community-themes/themes/*.json ~/.pi/agent/themes/
    @echo "✓ $(ls ~/.pi/agent/themes/*.json 2>/dev/null | wc -l | tr -d ' ') themes installed to ~/.pi/agent/themes/"

# Remove everything (extension + themes)
uninstall:
    @rm -f ~/.pi/agent/extensions/themes.ts
    @echo "✓ Removed themes.ts from ~/.pi/agent/extensions/"

# Uninstall the themes extension
uninstall:
    rm -f ~/.pi/agent/extensions/themes.ts
    echo "✓ Removed themes.ts from ~/.pi/agent/extensions/"

# Run pi with the extension directly (for testing)
# Removes installed copy first to avoid duplicate commands
test:
    rm -f ~/.pi/agent/extensions/themes.ts
    pi -e packages/coding-agent/examples/extensions/themes.ts

# List installed extensions
list:
    ls -la ~/.pi/agent/extensions/ 2>/dev/null || echo "No extensions directory"
