# Pi Themes Extension

# Install the themes extension to pi's global extensions directory
install:
    @mkdir -p ~/.pi/agent/extensions
    @cp -f packages/coding-agent/examples/extensions/themes.ts ~/.pi/agent/extensions/themes.ts
    @echo "✓ themes.ts installed to ~/.pi/agent/extensions/"

# Install community themes from pi-community-themes repo
install-themes:
    @mkdir -p ~/.pi/agent/themes
    @if [ -d ~/.pi/agent/themes/pi-community-themes ]; then \
        git -C ~/.pi/agent/themes/pi-community-themes fetch --quiet && git -C ~/.pi/agent/themes/pi-community-themes reset --hard origin/main --quiet; \
    else \
        git clone --depth 1 https://github.com/hasit/pi-community-themes.git ~/.pi/agent/themes/pi-community-themes; \
    fi
    @cp -f ~/.pi/agent/themes/pi-community-themes/themes/*.json ~/.pi/agent/themes/
    @echo "✓ $(ls ~/.pi/agent/themes/*.json 2>/dev/null | wc -l | tr -d ' ') themes installed to ~/.pi/agent/themes/"

# Remove the themes extension
uninstall:
    @rm -f ~/.pi/agent/extensions/themes.ts
    @echo "✓ Removed themes.ts from ~/.pi/agent/extensions/"

# Run pi with the extension directly (for testing)
# Removes installed copy first to avoid duplicate commands
test:
    rm -f ~/.pi/agent/extensions/themes.ts
    pi -e packages/coding-agent/examples/extensions/themes.ts

# List installed extensions
list:
    ls -la ~/.pi/agent/extensions/ 2>/dev/null || echo "No extensions directory"
