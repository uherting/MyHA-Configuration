"""Constants for Notification History."""
from __future__ import annotations

DOMAIN = "notification_history"

CONF_TARGETS = "targets"
CONF_MAX_DAYS = "max_days"
CONF_MAX_COUNT = "max_count"
CONF_LOGBOOK = "logbook"
CONF_PERSISTENT = "persistent"
CONF_DELETED_DAYS = "deleted_days"
CONF_ACTION_HOURS = "action_hours"

DEFAULT_MAX_DAYS = 90
DEFAULT_MAX_COUNT = 500
# A notification's buttons can be run from the history for this many hours after it was sent
# (0: never). An old "Open the gate?" must not stay one tap away for months.
DEFAULT_ACTION_HOURS = 24

# A deleted notification is never removed for good less than this many seconds after
# it was deleted, even with deleted_days = 0: time for Undo, or to restore a wrong tap.
DELETED_GRACE = 600

# Notify platforms that write to a log or a file: not notifications a person
# receives, so never recorded. persistent_notification has its own panel in HA.
# A notify group calls notify again for each of its members, which are recorded
# themselves: recording the group too would show every notification twice.
EXCLUDED_PLATFORMS = frozenset({"file", "syslog", "persistent_notification", "group"})
EXCLUDED_SERVICES = frozenset({"persistent_notification"})

# Target of the records made from persistent notifications (the sidebar bell), when
# the option is on. They are read from persistent_notification itself, not from notify calls.
PERSISTENT_TARGET = "persistent_notification"

# Companion app command messages (iOS and Android): they drive the app, they are
# not shown to anyone (TTS: Android speaks data.tts_text, nothing is displayed).
# See companion.home-assistant.io/docs/notifications/notification-commands
COMMAND_MESSAGES = frozenset(
    {
        "TTS",
        "clear_badge",
        "clear_notification",
        "remove_channel",
        "request_location_update",
        "update_complications",
        "update_widgets",
    }
)
COMMAND_PREFIXES = ("command_", "kiosk_")

EVENT_ACTION = "mobile_app_notification_action"
EVENT_CLEARED = "mobile_app_notification_cleared"

STATUS_SENT = "sent"
STATUS_REPLACED = "replaced"
STATUS_REMOVED = "removed"  # clear_notification sent by HA for this tag
STATUS_CLEARED = "cleared"  # dismissed on the device (Android only)
STATUS_ACTION = "action"  # a button was tapped, see record["action_title"]

SIGNAL_UPDATED = f"{DOMAIN}_updated"
