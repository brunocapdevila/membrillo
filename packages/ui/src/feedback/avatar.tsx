import { avatar, avatarMore, avatarPicture, avatarStack } from "@membrillo/design/styles/avatar";
import { useState } from "react";
import { Focusable } from "react-aria-components";
import { Tooltip, TooltipTrigger } from "../overlays/overlays.tsx";

export interface AvatarProps {
  /** Who: their first letter is drawn when there is no picture, and the whole name on hover. */
  name: string;
  /** Their colour, behind the letter. */
  color: string;
  /** Their profile picture's address; the letter when none, or when it fails to load. */
  picture?: string;
  /** Said on hover in place of the name: "Ana (you)", "Bruno · sketch 1". */
  label?: string;
}

/** The first letter of a name, as a person reads it: a whole grapheme (an accent, an emoji), never half of one. */
export const initialOf = (name: string): string => {
  const [first] = new Intl.Segmenter().segment(name.trim());
  return first?.segment.toLocaleUpperCase() ?? "?";
};

/** One person, round: their picture, or their first letter on their colour; their name on hover. */
export function Avatar({ name, color, picture, label = name }: AvatarProps) {
  const [broken, setBroken] = useState(false);
  const shown = picture !== undefined && !broken;
  return (
    <TooltipTrigger delay={300} closeDelay={0}>
      <Focusable>
        <span
          className={avatar}
          role="img"
          aria-label={label}
          tabIndex={0}
          style={shown ? undefined : { background: color }}
        >
          {shown ? (
            <img className={avatarPicture} src={picture} alt="" onError={() => setBroken(true)} />
          ) : (
            initialOf(name)
          )}
        </span>
      </Focusable>
      <Tooltip>{label}</Tooltip>
    </TooltipTrigger>
  );
}

/** One person of a stack: an avatar's props, and a key telling them apart. */
export interface AvatarPerson extends AvatarProps {
  key: string;
}

export interface AvatarStackProps {
  /** What the row is, for a screen reader: "Who is here". */
  "aria-label": string;
  /** Who, in order: the first drawn leftmost. */
  people: readonly AvatarPerson[];
  /** The most avatars drawn; past it, the last place says how many more ("+3"), named on hover. */
  max?: number;
}

/** People in a row, each over the one before: the first `max`, then how many more. */
export function AvatarStack({ "aria-label": label, people, max = 5 }: AvatarStackProps) {
  const fits = people.length <= max;
  // One at the least before "+N": the first (this person, in a presence) never hidden.
  const shown = fits ? people : people.slice(0, Math.max(1, max - 1));
  const rest = people.slice(shown.length);
  const named = rest.map((one) => one.label ?? one.name).join(", ");
  return (
    <span className={avatarStack} role="group" aria-label={label}>
      {shown.map(({ key, ...one }) => (
        <Avatar key={key} {...one} />
      ))}
      {rest.length > 0 && (
        <TooltipTrigger delay={300} closeDelay={0}>
          <Focusable>
            <span
              className={`${avatar} ${avatarMore}`}
              role="img"
              aria-label={`${rest.length} more: ${named}`}
              tabIndex={0}
            >
              +{rest.length}
            </span>
          </Focusable>
          <Tooltip>{named}</Tooltip>
        </TooltipTrigger>
      )}
    </span>
  );
}
