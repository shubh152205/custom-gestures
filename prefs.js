/**
 * Custom Touchpad Gestures — Preferences UI
 *
 * Displays a libadwaita preferences window inside the GNOME Extensions app
 * with dropdown selectors for every gesture and sliders for sensitivity.
 */

import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

// All available actions a gesture can be mapped to.
// Order matters — the index is used by the ComboRow.
const ACTIONS = [
    {id: 'none',            label: 'None (disabled)'},
    {id: 'back',            label: 'Back — Alt + ←'},
    {id: 'forward',         label: 'Forward — Alt + →'},
    {id: 'overview',        label: 'Overview / Task View'},
    {id: 'show-desktop',    label: 'Show Desktop — Super + D'},
    {id: 'prev-window',     label: 'Previous Window — Alt + Shift + Tab'},
    {id: 'next-window',     label: 'Next Window — Alt + Tab'},
    {id: 'close-window',    label: 'Close Window — Alt + F4'},
    {id: 'minimize-window', label: 'Minimize Window — Super + H'},
    {id: 'play-pause',      label: 'Play / Pause'},
    {id: 'volume-up',       label: 'Volume Up'},
    {id: 'volume-down',     label: 'Volume Down'},
    {id: 'prev-track',      label: 'Previous Track'},
    {id: 'next-track',      label: 'Next Track'},
    {id: 'screenshot',      label: 'Screenshot — Print'},
    {id: 'screenshot-area', label: 'Screenshot Area — Shift + Print'},
];

const ACTION_IDS = ACTIONS.map(a => a.id);

export default class CustomGesturesPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        window.set_default_size(500, 700);

        // ========== Page: Gestures ==========
        const gesturePage = new Adw.PreferencesPage({
            title: 'Gestures',
            icon_name: 'input-touchpad-symbolic',
        });
        window.add(gesturePage);

        // --- Three-finger group ---
        const group3 = new Adw.PreferencesGroup({
            title: 'Three-Finger Gestures',
            description: 'Choose what each three-finger touchpad gesture does.',
        });
        gesturePage.add(group3);

        this._addComboRow(group3, settings, 'three-finger-tap',         'Tap',         '👆');
        this._addComboRow(group3, settings, 'three-finger-swipe-up',    'Swipe Up',    '⬆️');
        this._addComboRow(group3, settings, 'three-finger-swipe-down',  'Swipe Down',  '⬇️');
        this._addComboRow(group3, settings, 'three-finger-swipe-left',  'Swipe Left',  '⬅️');
        this._addComboRow(group3, settings, 'three-finger-swipe-right', 'Swipe Right', '➡️');

        // --- Four-finger group ---
        const group4 = new Adw.PreferencesGroup({
            title: 'Four-Finger Gestures',
            description: 'Choose what each four-finger touchpad gesture does.',
        });
        gesturePage.add(group4);

        this._addComboRow(group4, settings, 'four-finger-tap',         'Tap',         '👆');
        this._addComboRow(group4, settings, 'four-finger-swipe-up',    'Swipe Up',    '⬆️');
        this._addComboRow(group4, settings, 'four-finger-swipe-down',  'Swipe Down',  '⬇️');
        this._addComboRow(group4, settings, 'four-finger-swipe-left',  'Swipe Left',  '⬅️');
        this._addComboRow(group4, settings, 'four-finger-swipe-right', 'Swipe Right', '➡️');

        // ========== Page: Sensitivity ==========
        const sensPage = new Adw.PreferencesPage({
            title: 'Sensitivity',
            icon_name: 'preferences-other-symbolic',
        });
        window.add(sensPage);

        const sensGroup = new Adw.PreferencesGroup({
            title: 'Gesture Thresholds',
            description: 'Fine-tune how much finger movement is needed to trigger gestures.',
        });
        sensPage.add(sensGroup);

        this._addSpinRow(sensGroup, settings, 'tap-threshold',
            'Tap Threshold (px)',
            'Maximum movement to still count as a tap. Increase if taps register as swipes.',
            5, 100, 5);

        this._addSpinRow(sensGroup, settings, 'swipe-threshold',
            'Swipe Threshold (px)',
            'Minimum movement for a directional swipe. Decrease if swipes feel sluggish.',
            20, 300, 5);
    }

    /**
     * Add a ComboRow that binds to a GSettings string key.
     */
    _addComboRow(group, settings, key, title, icon) {
        const model = new Gtk.StringList();
        for (const action of ACTIONS)
            model.append(action.label);

        const row = new Adw.ComboRow({
            title: `${icon}  ${title}`,
            model,
        });

        // Set current selection from settings
        const currentId = settings.get_string(key);
        const idx = ACTION_IDS.indexOf(currentId);
        if (idx >= 0)
            row.set_selected(idx);

        // Write back on change
        row.connect('notify::selected', () => {
            const selected = row.get_selected();
            if (selected >= 0 && selected < ACTION_IDS.length)
                settings.set_string(key, ACTION_IDS[selected]);
        });

        group.add(row);
    }

    /**
     * Add a SpinRow that binds to a GSettings integer key.
     */
    _addSpinRow(group, settings, key, title, subtitle, min, max, step) {
        const row = new Adw.SpinRow({
            title,
            subtitle,
            adjustment: new Gtk.Adjustment({
                lower: min,
                upper: max,
                step_increment: step,
                value: settings.get_int(key),
            }),
        });

        row.connect('notify::value', () => {
            settings.set_int(key, row.get_value());
        });

        group.add(row);
    }
}
