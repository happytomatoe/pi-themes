# Pi Themes Extension

# Install the themes extension to pi's global extensions directory
install:
    mkdir -p ~/.pi/agent/extensions
    cp packages/coding-agent/examples/extensions/themes.ts ~/.pi/agent/extensions/themes.ts
    echo "✓ Installed themes.ts to ~/.pi/agent/extensions/"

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
