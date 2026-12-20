"use client";
import { dotNotationGet } from "@lololabs/easyblocks-utils";
import React, { ReactElement } from "react";
import { InternalNoCodeComponentProps } from "../../../components/ComponentBuilder/ComponentBuilder";
import { InlineTextarea } from "./InlineTextarea";
import { useEasyblocksCanvasSelector } from "../../../_internals";

type TextProps = {
  value: string | undefined;
  Text: ReactElement;
} & InternalNoCodeComponentProps;

function TextEditor(props: TextProps) {
  const {
    Text,
    value,
    __easyblocks: { path, runtime },
  } = props;

  const valuePath = `${path}.value`;
  const slice = useEasyblocksCanvasSelector(
    (state) => {
      if (!state) {
        return { ready: false as const, configValue: undefined };
      }
      return {
        ready: true as const,
        configValue: dotNotationGet(state.formValues, valuePath),
      };
    },
    (a, b) => a.ready === b.ready && a.configValue === b.configValue
  );

  if (!slice.ready) {
    return null;
  }

  const isLocalTextReference = Boolean(
    slice.configValue?.id?.startsWith("local.")
  );

  return (
    <Text.type {...Text.props} as={"div"}>
      {isLocalTextReference ? (
        <InlineTextarea
          path={path}
          placeholder={"Here goes text content"}
          stitches={runtime.stitches}
        />
      ) : (
        value ?? <span>&nbsp;</span>
      )}
    </Text.type>
  );
}

export { TextEditor };
