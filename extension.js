/**
 * Custom Touchpad Gestures - GNOME Shell Extension
 *
 * Intercepts 3-finger and 4-finger touchpad swipe/tap events and
 * dispatches configurable actions. All gesture-to-action mappings
 * are stored in GSettings and can be changed from the preferences UI.
 */

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

/**
 * Lookup table: action-id → array of Clutter keyvals to simulate,
 * or a special string handled in _executeAction().
 */
const ACTION_KEYVALS = {
    'none':            null,
    'back':            [Clutter.KEY_Alt_L, Clutter.KEY_Left],
    'forward':         [Clutter.KEY_Alt_L, Clutter.KEY_Right],
    'overview':        '__overview__',
    'show-desktop':    [Clutter.KEY_Super_L, Clutter.KEY_d],
    'prev-window':     [Clutter.KEY_Alt_L, Clutter.KEY_Shift_L, Clutter.KEY_Tab],
    'next-window':     [Clutter.KEY_Alt_L, Clutter.KEY_Tab],
    'close-window':    [Clutter.KEY_Alt_L, Clutter.KEY_F4],
    'minimize-window': [Clutter.KEY_Super_L, Clutter.KEY_h],
    'play-pause':      [Clutter.KEY_XF86AudioPlay],
    'volume-up':       [Clutter.KEY_XF86AudioRaiseVolume],
    'volume-down':     [Clutter.KEY_XF86AudioLowerVolume],
    'prev-track':      [Clutter.KEY_XF86AudioPrev],
    'next-track':      [Clutter.KEY_XF86AudioNext],
    'screenshot':      [Clutter.KEY_Print],
    'screenshot-area': [Clutter.KEY_Shift_L, Clutter.KEY_Print],
};

/**
 * Settings key for each (fingers, gesture-type) combination.
 */
const GESTURE_KEYS = {
    '3-tap':    'three-finger-tap',
    '3-up':     'three-finger-swipe-up',
    '3-down':   'three-finger-swipe-down',
    '3-left':   'three-finger-swipe-left',
    '3-right':  'three-finger-swipe-right',
    '4-tap':    'four-finger-tap',
    '4-up':     'four-finger-swipe-up',
    '4-down':   'four-finger-swipe-down',
    '4-left':   'four-finger-swipe-left',
    '4-right':  'four-finger-swipe-right',
};

export default class CustomGesturesExtension extends Extension {
    enable() {
        this._gestureState = null;
        this._savedTrackers = [];

        // Load settings
        this._settings = this.getSettings();

        // Create virtual keyboard for simulating key presses
        const seat = Clutter.get_default_backend().get_default_seat();
        this._virtualKeyboard = seat.create_virtual_device(
            Clutter.InputDeviceType.KEYBOARD_DEVICE
        );

        // Disable built-in 3-finger gesture handlers so we can override them
        this._disableBuiltinGestures();

        // Connect our gesture handler on the stage (capture phase)
        this._stageEventId = global.stage.connect(
            'captured-event::touchpad',
            this._onTouchpadEvent.bind(this)
        );

        console.log('[CustomGestures] Extension enabled');
    }

    disable() {
        if (this._stageEventId) {
            global.stage.disconnect(this._stageEventId);
            this._stageEventId = null;
        }

        this._restoreBuiltinGestures();

        this._virtualKeyboard = null;
        this._gestureState = null;
        this._settings = null;

        console.log('[CustomGestures] Extension disabled');
    }

    // ── Built-in gesture override ──────────────────────────────────

    _disableBuiltinGestures() {
        try {
            const controls = Main.overview._overview._controls;
            if (controls._swipeTracker) {
                controls._swipeTracker.enabled = false;
                this._savedTrackers.push(controls._swipeTracker);
            }
        } catch (e) {
            console.log(`[CustomGestures] Could not disable overview tracker: ${e.message}`);
        }

        try {
            if (Main.wm._workspaceAnimation?._swipeTracker) {
                Main.wm._workspaceAnimation._swipeTracker.enabled = false;
                this._savedTrackers.push(Main.wm._workspaceAnimation._swipeTracker);
            }
        } catch (e) {
            console.log(`[CustomGestures] Could not disable workspace tracker: ${e.message}`);
        }
    }

    _restoreBuiltinGestures() {
        for (const tracker of this._savedTrackers)
            tracker.enabled = true;
        this._savedTrackers = [];
    }

    // ── Event handling ─────────────────────────────────────────────

    _onTouchpadEvent(_actor, event) {
        if (event.type() !== Clutter.EventType.TOUCHPAD_SWIPE)
            return Clutter.EVENT_PROPAGATE;

        const fingers = event.get_touchpad_gesture_finger_count();
        if (fingers !== 3 && fingers !== 4)
            return Clutter.EVENT_PROPAGATE;

        const phase = event.get_gesture_phase();
        const [dx, dy] = event.get_gesture_motion_delta();

        switch (phase) {
            case Clutter.TouchpadGesturePhase.BEGIN:
                this._gestureState = {
                    fingers, 
                    totalDx: 0, 
                    totalDy: 0, 
                    triggered: false,
                    isTap: true
                };
                console.log(`[CustomGestures] Gesture BEGIN: ${fingers} fingers`);
                return Clutter.EVENT_STOP;

            case Clutter.TouchpadGesturePhase.UPDATE:
                if (this._gestureState) {
                    this._gestureState.totalDx += dx;
                    this._gestureState.totalDy += dy;

                    const absDx = Math.abs(this._gestureState.totalDx);
                    const absDy = Math.abs(this._gestureState.totalDy);
                    const swipeThreshold = this._settings.get_int('swipe-threshold');
                    const tapThreshold = this._settings.get_int('tap-threshold');

                    if (absDx > tapThreshold || absDy > tapThreshold) {
                        this._gestureState.isTap = false;
                    }

                    // Trigger SWIPE immediately when threshold is crossed
                    if (!this._gestureState.triggered && (absDx > swipeThreshold || absDy > swipeThreshold)) {
                        this._gestureState.triggered = true;
                        this._resolveGesture(this._gestureState);
                    }
                }
                return Clutter.EVENT_STOP;

            case Clutter.TouchpadGesturePhase.END:
                if (this._gestureState) {
                    // If it never crossed the swipe threshold but is still a valid tap
                    if (!this._gestureState.triggered && this._gestureState.isTap) {
                        this._resolveGesture(this._gestureState);
                    }
                    this._gestureState = null;
                }
                this._releaseHeldModifiers();
                console.log(`[CustomGestures] Gesture END`);
                return Clutter.EVENT_STOP;

            case Clutter.TouchpadGesturePhase.CANCEL:
                this._gestureState = null;
                this._releaseHeldModifiers();
                return Clutter.EVENT_STOP;
        }

        return Clutter.EVENT_PROPAGATE;
    }

    // ── Gesture classification ─────────────────────────────────────

    _resolveGesture({fingers, totalDx, totalDy}) {
        const absDx = Math.abs(totalDx);
        const absDy = Math.abs(totalDy);

        const tapThreshold   = this._settings.get_int('tap-threshold');
        const swipeThreshold = this._settings.get_int('swipe-threshold');

        let gestureTag;

        if (absDx < tapThreshold && absDy < tapThreshold) {
            gestureTag = `${fingers}-tap`;
        } else if (absDx > absDy && absDx > swipeThreshold) {
            gestureTag = totalDx < 0 ? `${fingers}-left` : `${fingers}-right`;
        } else if (absDy > swipeThreshold) {
            gestureTag = totalDy < 0 ? `${fingers}-up` : `${fingers}-down`;
        } else {
            return; // movement too ambiguous
        }

        const settingsKey = GESTURE_KEYS[gestureTag];
        if (!settingsKey) return;

        const actionId = this._settings.get_string(settingsKey);
        this._executeAction(actionId);
    }

    // ── Action dispatch ────────────────────────────────────────────

    _executeAction(actionId) {
        if (!actionId || actionId === 'none')
            return;

        const mapping = ACTION_KEYVALS[actionId];
        if (mapping === null || mapping === undefined)
            return;

        // Special-case actions that need Shell API calls
        if (mapping === '__overview__') {
            Main.overview.toggle();
            return;
        }

        // Otherwise it's an array of keyvals to simulate.
        // We hold modifier keys until the user lifts their fingers,
        // which makes UI elements like the Alt+Tab switcher stay open and animate properly.
        this._pressKeys(mapping, true);
    }

    _pressKeys(keyvals, holdModifiers = false) {
        const time = GLib.get_monotonic_time();
        const modifiers = [
            Clutter.KEY_Alt_L, Clutter.KEY_Alt_R, 
            Clutter.KEY_Super_L, Clutter.KEY_Super_R, 
            Clutter.KEY_Control_L, Clutter.KEY_Control_R
        ];

        if (!this._heldModifiers) this._heldModifiers = [];

        // Press all keys
        for (const key of keyvals) {
            this._virtualKeyboard.notify_keyval(time, key, Clutter.KeyState.PRESSED);
            if (holdModifiers && modifiers.includes(key)) {
                if (!this._heldModifiers.includes(key)) {
                    this._heldModifiers.push(key);
                }
            }
        }

        // Release non-modifier keys immediately
        for (let i = keyvals.length - 1; i >= 0; i--) {
            const key = keyvals[i];
            if (holdModifiers && modifiers.includes(key)) continue;
            this._virtualKeyboard.notify_keyval(time, key, Clutter.KeyState.RELEASED);
        }
    }

    _releaseHeldModifiers() {
        if (!this._heldModifiers || this._heldModifiers.length === 0) return;
        const time = GLib.get_monotonic_time();
        for (const key of this._heldModifiers) {
            this._virtualKeyboard.notify_keyval(time, key, Clutter.KeyState.RELEASED);
        }
        this._heldModifiers = [];
    }
}
