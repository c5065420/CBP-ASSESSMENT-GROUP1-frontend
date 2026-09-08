import type { CommandType } from "../../api/types";

/**
 * The device only has a buzzer wired up (see coldchain-pi-agent/actuator.py)
 * — there's no cooling relay — so every TURN_COOLING_ON command currently
 * comes back FAILED with the device's raw "Unsupported command_type: '...'"
 * message. Map that (and any future not-yet-supported type) to copy an
 * operator can actually act on, instead of a Python-flavoured error string.
 */
const UNSUPPORTED_COMMAND_MESSAGE: Partial<Record<CommandType, string>> = {
  TURN_COOLING_ON:
    "No cooling actuator is installed on this device — only the buzzer is wired up.",
};

const UNSUPPORTED_PATTERN = /^unsupported command_type:\s*['"]?(\w+)['"]?\.?$/i;

/**
 * Turns a device-reported failure_reason into a professional, user-facing
 * message. Recognizes the device's known "unsupported command" report;
 * anything else is lightly cleaned up (dropped exception-style prefix,
 * sentence case, trailing punctuation) rather than shown verbatim.
 */
export function formatFailureReason(
  reason: string,
  commandType: CommandType,
): string {
  const trimmed = reason.trim();
  if (!trimmed) return "";

  const unsupported = trimmed.match(UNSUPPORTED_PATTERN);
  if (unsupported) {
    return (
      UNSUPPORTED_COMMAND_MESSAGE[commandType] ??
      `The device doesn't recognize the ${unsupported[1]} command.`
    );
  }

  const withoutPrefix = trimmed.replace(/^[A-Za-z][\w.]*(Error|Exception):\s*/, "");
  const sentence = withoutPrefix.charAt(0).toUpperCase() + withoutPrefix.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}
