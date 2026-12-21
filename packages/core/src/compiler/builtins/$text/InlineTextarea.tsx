import { dotNotationGet } from "@lololabs/easyblocks-utils";
import React, { ElementRef, useRef, useState } from "react";
import { flushSync } from "react-dom";
import TextareaAutosize from "react-textarea-autosize";
import { useTextValue } from "../useTextValue";
import { useEasyblocksCanvasSelector } from "../../../_internals";

const inlineTextareaClassCache = new WeakMap<object, string>();

function getInlineTextareaClassName(stitches: any): string {
  const cached = inlineTextareaClassCache.get(stitches);
  if (cached) return cached;

  const className = stitches
    .css({
      width: "100%",
      wordWrap: "break-word",
      display: "block",
      fontSize: "inherit",
      fontFamily: "inherit",
      fontWeight: "inherit",
      boxSizing: "border-box",
      color: "inherit",
      letterSpacing: "inherit",
      lineHeight: "inherit",
      margin: "0 auto",
      maxWidth: "inherit",
      textTransform: "inherit",
      backgroundColor: "inherit",
      textAlign: "inherit",
      outline: "none",
      resize: "none",
      border: "none",
      overflow: "visible",
      position: "relative",
      padding: 0,
      "-ms-overflow-style": "none",
      "&::-webkit-scrollbar": {
        display: "none",
      },
      pointerEvents: "none",
      '&[data-enabled="true"]': {
        pointerEvents: "auto",
      },
    })()
    .toString();

  inlineTextareaClassCache.set(stitches, className);
  return className;
}

interface InlineTextProps {
  path: string;
  placeholder?: string;
  stitches: any;
}

export function InlineTextarea(props: InlineTextProps) {
  const valuePath = `${props.path}.value`;
  const slice = useEasyblocksCanvasSelector(
    (state) => {
      if (!state) {
        return null;
      }
      return {
        value: dotNotationGet(state.formValues, valuePath),
        locale: state.locale,
        locales: state.locales,
      };
    },
    (a, b) => {
      if (a === b) return true;
      if (!a || !b) return false;
      return (
        a.value === b.value && a.locale === b.locale && a.locales === b.locales
      );
    }
  );

  if (!slice) {
    return null;
  }

  return (
    <InlineTextareaInner
      {...props}
      value={slice.value}
      locale={slice.locale}
      locales={slice.locales}
    />
  );
}

function InlineTextareaInner({
  path,
  placeholder,
  stitches,
  value,
  locale,
  locales,
}: InlineTextProps & {
  value: any;
  locale: string;
  locales: any;
}) {
  const [isEnabled, setIsEnabled] = useState(false);
  const textAreaRef = useRef<ElementRef<"textarea">>(null);
  const valuePath = `${path}.value`;

  const inputProps = useTextValue(
    value,
    (val: string | null) => {
      window.parent.postMessage(
        {
          type: "@easyblocks-editor/form-change",
          payload: {
            key: valuePath,
            value: val,
          },
        },
        "*"
      );
    },
    locale,
    locales,
    placeholder
  );

  const className = getInlineTextareaClassName(stitches);

  return (
    <div
      onMouseDown={(event) => {
        if (event.detail === 2) {
          event.preventDefault();

          flushSync(() => {
            setIsEnabled(true);
          });

          textAreaRef.current?.select();
        }
      }}
    >
      <TextareaAutosize
        className={className}
        data-enabled={isEnabled ? "true" : "false"}
        rows={1}
        {...inputProps}
        ref={textAreaRef}
        onMouseDown={(event) => {
          if (isEnabled) {
            event.stopPropagation();
            return;
          }
        }}
        onBlur={() => {
          setIsEnabled(false);
        }}
      />
    </div>
  );
}
