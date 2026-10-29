import { Menu, MenuItem, Modal } from "membrillo-ui";
import { groupedInput, inputGroup } from "membrillo-design/styles/field";
import { useMemo, useState } from "react";
import { useFilter } from "react-aria";
import { Autocomplete, Dialog, Input, SearchField } from "react-aria-components";
import { formatKeybinding } from "./commands.ts";
import { useCommand, useCommandRegistry, useCommands } from "./keyboard.tsx";
import * as css from "./workbench.css.ts";

/**
 * The command palette: every command, searchable, with its shortcut and
 * its description. Opens
 * on ⇧⌘P (Ctrl+Shift+P) or F1; Enter runs the chosen command.
 */
export function CommandPalette({ keybinding = "Mod+Shift+P" }: { keybinding?: string }) {
  const registry = useCommandRegistry();
  const commands = useCommands();
  const [isOpen, setOpen] = useState(false);
  const { contains } = useFilter({ sensitivity: "base" });
  useCommand(
    useMemo(
      () => ({
        id: "workbench.commandPalette",
        title: "Show all commands",
        category: "View",
        keybinding,
        run: () => setOpen(true),
      }),
      [keybinding],
    ),
  );
  useCommand(
    useMemo(
      () => ({
        id: "workbench.commandPaletteF1",
        title: "Show all commands (F1)",
        keybinding: "F1",
        run: () => setOpen(true),
      }),
      [],
    ),
  );
  const listed = commands.filter((command) => command.id !== "workbench.commandPaletteF1");
  return (
    <Modal isOpen={isOpen} onOpenChange={setOpen} className={css.palette}>
      <Dialog aria-label="Command palette" className={css.paletteBody}>
        <Autocomplete filter={contains}>
          <SearchField aria-label="Search commands" autoFocus className={inputGroup}>
            <Input className={groupedInput} placeholder="Type a command…" />
          </SearchField>
          <Menu
            className={css.paletteList}
            onAction={(id) => {
              setOpen(false);
              registry.run(String(id));
            }}
          >
            {listed.map((command) => (
              <MenuItem
                key={command.id}
                id={command.id}
                textValue={`${command.category ?? ""} ${command.title} ${command.description ?? ""}`}
                shortcut={
                  command.keybinding && formatKeybinding(command.keybinding, registry.platform)
                }
                description={command.description}
                isDisabled={command.enabled ? !command.enabled() : false}
              >
                {command.category && (
                  <span className={css.paletteCategory}>{command.category}:</span>
                )}
                {command.title}
              </MenuItem>
            ))}
          </Menu>
        </Autocomplete>
      </Dialog>
    </Modal>
  );
}
