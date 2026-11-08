import { dismissPopovers, Menu, MenuItem, Modal } from "membrillo-ui";
import { groupedInput, inputGroup } from "membrillo-design/styles/field";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFilter } from "react-aria";
import { Autocomplete, Dialog, Input, SearchField } from "react-aria-components";
import {
  shortcutOf,
  useAvailableIds,
  useCommand,
  useCommandRegistry,
  useCommands,
  useRunCommand,
} from "./keyboard.tsx";
import * as css from "./workbench.css.ts";

/**
 * The command palette: every command, searchable, with its shortcut and
 * its description. Opens
 * on ⇧⌘P (Ctrl+Shift+P) or F1; Enter runs the chosen command. A command with
 * a `preview` shows itself while the palette rests on it (a theme, worn for a
 * moment), taken back when the palette moves on or closes.
 */
export function CommandPalette({ keybinding = "Mod+Shift+P" }: { keybinding?: string }) {
  const [isOpen, setOpen] = useState(false);
  const opening = useRef<number | undefined>(undefined);
  const open = useCallback(() => {
    dismissPopovers();
    if (opening.current !== undefined) cancelAnimationFrame(opening.current);
    // Unmount the departing focus scopes, then let them restore focus before taking it.
    opening.current = requestAnimationFrame(() => {
      opening.current = requestAnimationFrame(() => {
        opening.current = undefined;
        setOpen(true);
      });
    });
  }, []);
  useEffect(
    () => () => {
      if (opening.current !== undefined) cancelAnimationFrame(opening.current);
    },
    [],
  );
  const { contains } = useFilter({ sensitivity: "base" });
  useCommand(
    useMemo(
      () => ({
        id: "workbench.commandPalette",
        title: "Show all commands",
        category: "View",
        keybinding,
        run: open,
      }),
      [keybinding, open],
    ),
  );
  useCommand(
    useMemo(
      () => ({
        id: "workbench.commandPaletteF1",
        title: "Show all commands (F1)",
        keybinding: "F1",
        run: open,
      }),
      [open],
    ),
  );
  return (
    <Modal isOpen={isOpen} onOpenChange={setOpen} className={css.palette}>
      <Dialog aria-label="Command palette" className={css.paletteBody}>
        <Autocomplete filter={contains}>
          <SearchField aria-label="Search commands" autoFocus className={inputGroup}>
            <Input className={groupedInput} placeholder="Type a command…" />
          </SearchField>
          <PaletteList close={() => setOpen(false)} />
        </Autocomplete>
      </Dialog>
    </Modal>
  );
}

/** The palette's commands, drawn only while it is open: availability is asked then, not on every notice. */
function PaletteList({ close }: { close: () => void }) {
  const registry = useCommandRegistry();
  const commands = useCommands();
  const available = useAvailableIds();
  const enabled = useMemo(() => new Set(available.split("\n")), [available]);
  const run = useRunCommand();
  const listed = commands.filter((command) => command.id !== "workbench.commandPaletteF1");
  // The command the palette rests on, and what takes back its preview.
  const undo = useRef<{ id: string; back: () => void } | undefined>(undefined);
  const unpreview = () => {
    undo.current?.back();
    undo.current = undefined;
  };
  // Closed without running: the preview is taken back.
  useEffect(() => unpreview, []);
  return (
    <Menu
      className={css.paletteList}
      onAction={(id) => {
        // Taken back, then run for good, in the same turn: nothing flickers.
        unpreview();
        close();
        run(String(id));
      }}
    >
      {listed.map((command) => (
        <MenuItem
          key={command.id}
          id={command.id}
          textValue={`${command.category ?? ""} ${command.title} ${command.description ?? ""}`}
          shortcut={shortcutOf(registry, command)}
          description={command.description}
          isDisabled={!enabled.has(command.id)}
          onHighlightChange={(highlighted) => {
            // Left (or filtered out): its own preview goes; another's stays.
            if (!highlighted) {
              if (undo.current?.id === command.id) unpreview();
              return;
            }
            unpreview();
            const back = registry.preview(command.id);
            if (back) undo.current = { id: command.id, back };
          }}
        >
          {command.category && <span className={css.paletteCategory}>{command.category}:</span>}
          {command.title}
        </MenuItem>
      ))}
    </Menu>
  );
}
