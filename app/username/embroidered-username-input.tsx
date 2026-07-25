"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveUsername } from "./actions";

const FIRST_PRINTABLE_ASCII = 32;
const LAST_PRINTABLE_ASCII = 126;
const ATLAS_COLUMNS = 16;
const MAX_USERNAME_LENGTH = 24;

function keepSupportedCharacters(value: string) {
  return Array.from(value)
    .filter((character) => {
      const codepoint = character.codePointAt(0);
      return (
        codepoint !== undefined &&
        codepoint >= FIRST_PRINTABLE_ASCII &&
        codepoint <= LAST_PRINTABLE_ASCII
      );
    })
    .slice(0, MAX_USERNAME_LENGTH)
    .join("");
}

function getAtlasPosition(character: string) {
  const codepoint = character.codePointAt(0);

  if (
    codepoint === undefined ||
    codepoint < FIRST_PRINTABLE_ASCII ||
    codepoint > LAST_PRINTABLE_ASCII
  ) {
    return null;
  }

  const index = codepoint - FIRST_PRINTABLE_ASCII;
  const column = index % ATLAS_COLUMNS;
  const row = Math.floor(index / ATLAS_COLUMNS);

  return {
    row,
    x: (column / (ATLAS_COLUMNS - 1)) * 100,
  };
}

export default function EmbroideredUsernameInput() {
  const fieldRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState("");
  const [glyphHeight, setGlyphHeight] = useState(58);
  const [isFocused, setIsFocused] = useState(false);
  const canContinue = value.trim().length > 0;

  const fitGlyphs = useCallback(() => {
    const field = fieldRef.current;

    if (!field) {
      return;
    }

    const characterCount = Math.max(1, value.length);
    const maxHeight = field.clientHeight * 0.84;
    const maxByWidth =
      (field.clientWidth * 0.94) / (characterCount * 0.8);
    const fittedHeight = Math.max(22, Math.min(maxHeight, maxByWidth));

    setGlyphHeight(fittedHeight);
  }, [value.length]);

  useEffect(() => {
    fitGlyphs();

    if (!fieldRef.current || !("ResizeObserver" in window)) {
      window.addEventListener("resize", fitGlyphs);
      return () => window.removeEventListener("resize", fitGlyphs);
    }

    const observer = new ResizeObserver(fitGlyphs);
    observer.observe(fieldRef.current);

    return () => observer.disconnect();
  }, [fitGlyphs]);

  return (
    <>
      <img
        className={`username-continue-prompt${canContinue ? " is-visible" : ""}`}
        src="/username-continue-prompt.svg"
        alt=""
        aria-hidden="true"
        draggable={false}
      />

      <form className="stitch-username-field" ref={fieldRef} action={saveUsername}>
        <span className="stitch-username-render" aria-hidden="true">
          {Array.from(value).map((character, index) => {
            const position = getAtlasPosition(character);

            if (!position) {
              return null;
            }

            return (
              <span
                className="stitch-glyph-sprite"
                key={`${character}-${index}`}
                style={{
                  width: `${glyphHeight * 0.8}px`,
                  height: `${glyphHeight}px`,
                  backgroundImage: `url("/embroidered-glyph-row-${position.row}.svg")`,
                  backgroundPosition: `${position.x}% 0`,
                }}
              />
            );
          })}
          {isFocused ? (
            <span
              className="stitch-username-caret"
              style={{ height: `${glyphHeight * 0.82}px` }}
            />
          ) : null}
        </span>

        <label className="sr-only" htmlFor="username">
          Create your username
        </label>
        <input
          className="stitch-username-input"
          id="username"
          name="username"
          type="text"
          value={value}
          maxLength={MAX_USERNAME_LENGTH}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(event) =>
            setValue(keepSupportedCharacters(event.currentTarget.value))
          }
        />
      </form>
    </>
  );
}
