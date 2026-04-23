# Custom Touchpad Gestures — GNOME Shell Extension

A GNOME Shell extension that maps multi-finger touchpad gestures to configurable actions. Every gesture can be customized from a settings UI — no code editing needed.

## Default Gesture Map

### Three-Finger Gestures

| Gesture      | Default Action       | Shortcut Sent       |
|--------------|----------------------|----------------------|
| Tap          | Go Back              | `Alt + ←`           |
| Swipe Up     | Overview / Task View | Shell Overview API   |
| Swipe Down   | Show Desktop         | `Super + D`         |
| Swipe Left   | Previous Window      | `Alt + Shift + Tab` |
| Swipe Right  | Next Window          | `Alt + Tab`         |

### Four-Finger Gestures

| Gesture      | Default Action | Key Sent              |
|--------------|----------------|------------------------|
| Tap          | Play / Pause   | `XF86AudioPlay`       |
| Swipe Up     | Volume Up      | `XF86AudioRaiseVolume`|
| Swipe Down   | Volume Down    | `XF86AudioLowerVolume`|
| Swipe Left   | Previous Track | `XF86AudioPrev`       |
| Swipe Right  | Next Track     | `XF86AudioNext`       |

## Available Actions

Every gesture can be set to any of these actions via the preferences UI:

| Action           | What It Does                   |
|------------------|--------------------------------|
| None             | Disabled                       |
| Back             | Alt + ← (browser/file back)   |
| Forward          | Alt + → (browser/file forward)|
| Overview         | Toggle GNOME Overview          |
| Show Desktop     | Super + D                      |
| Previous Window  | Alt + Shift + Tab              |
| Next Window      | Alt + Tab                      |
| Close Window     | Alt + F4                       |
| Minimize Window  | Super + H                      |
| Play / Pause     | Media play/pause key           |
| Volume Up        | Media volume up key            |
| Volume Down      | Media volume down key          |
| Previous Track   | Media previous track key       |
| Next Track       | Media next track key           |
| Screenshot       | Print Screen                   |
| Screenshot Area  | Shift + Print Screen           |

## Requirements

- GNOME Shell **45 – 49**
- Wayland or X11 session
- A touchpad that supports multi-finger gestures (libinput)

## Installation

```bash
cd gnome_gesture_extention
chmod +x install.sh
./install.sh
```

Then **log out and log back in** (Wayland) or press `Alt+F2 → r → Enter` (X11).

Finally, enable the extension:

```bash
gnome-extensions enable custom-gestures@shubh
```

## Configuration

Open the preferences UI:

```bash
gnome-extensions prefs custom-gestures@shubh
```

Or click the ⚙️ gear icon next to the extension in the **Extensions** app.

The preferences window has two pages:

1. **Gestures** — Dropdown menus for each of the 10 gesture slots
2. **Sensitivity** — Tap threshold and swipe threshold sliders

Changes take effect immediately (no restart needed).

## Debugging

```bash
# Live logs
journalctl -f -o cat /usr/bin/gnome-shell

# Extension status
gnome-extensions info custom-gestures@shubh

# GNOME Shell built-in debugger
# Press Alt+F2 → type "lg" → Enter
```

## Uninstall

```bash
gnome-extensions disable custom-gestures@shubh
rm -rf ~/.local/share/gnome-shell/extensions/custom-gestures@shubh
```
