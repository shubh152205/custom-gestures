#!/bin/bash
# Install / reinstall the Custom Touchpad Gestures extension

set -e

UUID="custom-gestures@shubh"
DEST="$HOME/.local/share/gnome-shell/extensions/$UUID"

echo "==> Installing Custom Touchpad Gestures extension..."

# Create target directories
mkdir -p "$DEST/schemas"

# Copy extension files
cp metadata.json "$DEST/"
cp extension.js  "$DEST/"
cp prefs.js      "$DEST/"
cp schemas/*.xml "$DEST/schemas/"

# Compile GSettings schema
echo "==> Compiling GSettings schema..."
glib-compile-schemas "$DEST/schemas/"

echo "==> Installed to $DEST"
echo ""
echo "Next steps:"
echo "  1. Restart GNOME Shell:"
echo "       • Wayland  → Log out and log back in"
echo "       • X11      → Press Alt+F2, type 'r', press Enter"
echo "  2. Enable the extension:"
echo "       gnome-extensions enable $UUID"
echo "  3. Open preferences:"
echo "       gnome-extensions prefs $UUID"
echo "  4. Verify it is running:"
echo "       gnome-extensions info $UUID"
echo ""
echo "To view logs:  journalctl -f -o cat /usr/bin/gnome-shell"
