import type { ReactNode } from "react";
import { IconRailItem } from "../navigation/icon-rail.tsx";
import { shortcutOf, useAvailable, useCommandById, useCommandRegistry } from "./keyboard.tsx";

/**
 * A command as an item of an `IconRail` (a sidebar's `railEnd`, say): its title the item's
 * name, its shortcut beside it in the tooltip, disabled while it cannot run; a press runs it.
 * Nothing without the command: an app that has none of that id shows no item.
 */
export function CommandRailItem({ command: id, icon }: { command: string; icon: ReactNode }) {
  const registry = useCommandRegistry();
  const command = useCommandById(id);
  const available = useAvailable(id);
  if (!command) return null;
  const shortcut = shortcutOf(registry, command);
  return (
    <IconRailItem
      label={command.title}
      tooltip={shortcut ? `${command.title}  ${shortcut}` : command.title}
      icon={icon}
      isDisabled={!available}
      onPress={() => void registry.run(id)}
      data-command={id}
    />
  );
}
