import { dismissPopovers, Menu, MenuItem, Modal } from "../index.ts";
import { groupedInput, inputGroup } from "@membrillo/design/styles/field";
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
import * as css from "@membrillo/design/styles/workbench";

/** The most frames the palette waits for a departing popover to hand focus back. */
const settleFrames = 12;

/** The popover focus is in, if any (React Aria marks every popover with its placement). */
const focusedPopover = () =>
  typeof document === "undefined"
    ? null
    : (document.activeElement?.closest("[data-placement]") ?? null);

/** Frames a popover takes to give focus back once it is gone (`restorePopoverFocus`: two). */
const restoreFrames = 3;
/**
 * Frames after which a popover still on the page is not departing (one its host keeps open);
 * a context menu takes up to four to go.
 */
const stayingFrames = 8;

/**
 * Whether the palette may take focus `frames` after a dismissal, `goneAt` the frame the
 * departing popover was first seen gone: focus has left it for somewhere on the page, or it
 * went and had its frames to give focus back, or it stays.
 */
const settled = (popover: Element | null, frames: number, goneAt: number | undefined) => {
  if (!popover) return true;
  const active = document.activeElement;
  if (active && active !== document.body && !popover.contains(active)) return true;
  if (goneAt !== undefined) return frames - goneAt >= restoreFrames;
  return frames >= stayingFrames;
};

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
    const departing = focusedPopover();
    dismissPopovers();
    if (opening.current !== undefined) cancelAnimationFrame(opening.current);
    // Unmount the departing focus scopes, then let them restore focus before taking it:
    // the palette gives focus back on closing to where it found it, so not to a menu's item
    // gone with its menu (focus would fall to the page).
    let frames = 0;
    let goneAt: number | undefined;
    const settle = () => {
      frames += 1;
      if (departing && goneAt === undefined && !departing.isConnected) goneAt = frames;
      if (frames < 2 || (frames < settleFrames && !settled(departing, frames, goneAt))) {
        opening.current = requestAnimationFrame(settle);
        return;
      }
      opening.current = undefined;
      setOpen(true);
    };
    opening.current = requestAnimationFrame(settle);
  }, []);
  useEffect(
    () => () => {
      if (opening.current !== undefined) cancelAnimationFrame(opening.current);
    },
    [],
  );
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
  return <CommandPicker isOpen={isOpen} onOpenChange={setOpen} />;
}

/**
 * The palette over some of the commands, opened by its host: a choice among
 * them by typing (File ▸ New's ways of making something, on one key). Each
 * is listed by its title alone, their category being the picker's own
 * `label`. Without `includes`, every command, as the palette itself.
 */
export function CommandPicker({
  isOpen,
  onOpenChange,
  label = "Command palette",
  placeholder = "Type a command…",
  includes,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
  placeholder?: string;
  /** The commands offered, by id. */
  includes?: (id: string) => boolean;
}) {
  const { contains } = useFilter({ sensitivity: "base" });
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} className={css.palette}>
      <Dialog aria-label={label} className={css.paletteBody}>
        <Autocomplete filter={contains}>
          <SearchField aria-label="Search commands" autoFocus className={inputGroup}>
            <Input className={groupedInput} placeholder={placeholder} />
          </SearchField>
          <PaletteList close={() => onOpenChange(false)} includes={includes} />
        </Autocomplete>
      </Dialog>
    </Modal>
  );
}

/** The palette's commands, drawn only while it is open: availability is asked then, not on every notice. */
function PaletteList({
  close,
  includes,
}: {
  close: () => void;
  includes?: (id: string) => boolean;
}) {
  const registry = useCommandRegistry();
  const commands = useCommands();
  const available = useAvailableIds();
  const enabled = useMemo(() => new Set(available.split("\n")), [available]);
  const run = useRunCommand();
  const listed = commands.filter(
    (command) => command.id !== "workbench.commandPaletteF1" && (includes?.(command.id) ?? true),
  );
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
          {/* A picker's commands are all of one kind, said by its label. */}
          {command.category && !includes && (
            <span className={css.paletteCategory}>{command.category}:</span>
          )}
          {command.title}
        </MenuItem>
      ))}
    </Menu>
  );
}
