import React, { memo } from "react";
import styled from "styled-components";
import { InternalField } from "@lololabs/easyblocks-core/_internals";

import { useEditorContext } from "./EditorContext";
import { SidebarFooter } from "./SidebarFooter";
import { FieldsBuilder } from "./tinacms/form-builder";
import { StyleReset } from "./tinacms/styles";

const resetStyle = { height: "100%" };

interface InlineSettingsProps {
  fields: InternalField[];
  componentPath?: string;
  formValues?: any;
}

export const InlineSettings = memo(
  ({ fields, componentPath, formValues }: InlineSettingsProps) => {
    const hasNoExtraFields = !(fields && fields.length);

    if (hasNoExtraFields) {
      return null;
    }

    return (
      <StyleReset style={resetStyle}>
        {/* IMPORTANT: This stop propagation fixes issues with toggle unclicking */}
        <SettingsContent
          fields={fields}
          componentPath={componentPath}
          formValues={formValues}
        />
      </StyleReset>
    );
  }
);

interface SettingsContentProps {
  title?: string;
  fields: InternalField[];
  componentPath?: string;
  formValues?: any;
}

function SettingsContent({
  fields,
  componentPath,
  formValues,
}: SettingsContentProps) {
  const { form, focussedField } = useEditorContext();

  return (
    <FormBody id="sidebar-panels-root">
      <Wrapper>
        <FieldsBuilder
          form={form}
          fields={fields}
          componentPath={componentPath}
          formValues={formValues}
        />
        <SidebarFooter paths={focussedField} />
      </Wrapper>
    </FormBody>
  );
}

const FormBody = styled.div`
  position: relative;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  border-top: 1px solid var(--tina-color-grey-2);
  background-color: white;
`;

const Wrapper = styled.div`
  display: block;
  margin: 0 auto;
  width: 100%;
  height: 100%;
  overflow-y: auto;
`;
