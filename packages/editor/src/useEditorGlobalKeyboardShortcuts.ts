import {
  EditorContextType,
  duplicateConfig,
} from "@lololabs/easyblocks-core/_internals";
import {
  dotNotationGet,
  preOrderPathComparator,
} from "@lololabs/easyblocks-utils";
import { useEffect, useRef } from "react";

const GLOBAL_SHORTCUTS_KEYS = [
  "Delete",
  "Backspace",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "l",
  "L",
];

const DATA_TRANSFER_FORMAT = "text/x-shopstory";

function useEditorGlobalKeyboardShortcuts(editorContext: EditorContextType) {
  const editorContextRef = useRef(editorContext);
  editorContextRef.current = editorContext;
  const disableShortcuts = Boolean(editorContext.disableShortcuts);

  useEffect(() => {
    if (disableShortcuts) {
      return;
    }

    function handleKeydown(event: KeyboardEvent): void {
      if (isTargetInputElement(event.target)) {
        return;
      }

      const { focussedField: focusedFields, actions } =
        editorContextRef.current;

      if (!isGlobalShortcut(event) || !isAnyFieldSelected(focusedFields)) {
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        actions.removeItems(focusedFields);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        actions.moveItems(focusedFields, "top");
      } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        actions.moveItems(focusedFields, "bottom");
      } else if (event.key.toUpperCase() === "L") {
        actions.logSelectedItems();
      }
    }

    function handleCopy(event: ClipboardEvent): void {
      const ctx = editorContextRef.current;
      const focusedFields = ctx.focussedField;
      if (!canHandleCopyPaste(focusedFields, event)) {
        return;
      }

      const configs = getConfigsToCopy(focusedFields, ctx);

      event.preventDefault();
      event.clipboardData?.setData(
        DATA_TRANSFER_FORMAT,
        JSON.stringify(configs)
      );
    }

    function handleCut(event: ClipboardEvent): void {
      const ctx = editorContextRef.current;
      const focusedFields = ctx.focussedField;
      if (!canHandleCopyPaste(focusedFields, event)) {
        return;
      }

      const configs = getConfigsToCopy(focusedFields, ctx);

      event.preventDefault();
      event.clipboardData?.setData(
        DATA_TRANSFER_FORMAT,
        JSON.stringify(configs)
      );

      ctx.actions.removeItems(focusedFields);
    }

    function handlePaste(event: ClipboardEvent): void {
      const ctx = editorContextRef.current;
      const focusedFields = ctx.focussedField;
      if (!canHandleCopyPaste(focusedFields, event)) {
        return;
      }

      const rawData = event.clipboardData?.getData(DATA_TRANSFER_FORMAT);

      if (!rawData || rawData === "") {
        return;
      }

      try {
        const parsedData = JSON.parse(rawData);

        const data = Array.isArray(parsedData) ? parsedData : [parsedData];

        ctx.actions.pasteItems(data);
        event.preventDefault();
      } catch (e) {
        console.error(e);
        return;
      }
    }

    window.document.addEventListener("keydown", handleKeydown);
    window.document.addEventListener("copy", handleCopy);
    window.document.addEventListener("cut", handleCut);
    window.document.addEventListener("paste", handlePaste);

    return () => {
      window.document.removeEventListener("keydown", handleKeydown);
      window.document.removeEventListener("copy", handleCopy);
      window.document.removeEventListener("cut", handleCut);
      window.document.removeEventListener("paste", handlePaste);
    };
  }, [disableShortcuts]);
}

const INTERACTIVE_ROLES = new Set([
  "textbox",
  "combobox",
  "listbox",
  "option",
  "radio",
  "radiogroup",
  "slider",
  "spinbutton",
  "switch",
  "menuitem",
]);

function isTargetInputElement(target: EventTarget | null): boolean {
  if (!isTargetHtmlElement(target)) {
    return false;
  }

  if (
    ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "SUMMARY"].includes(
      target.tagName
    )
  ) {
    return true;
  }

  if (target.isContentEditable === true) {
    return true;
  }

  const role =
    typeof target.getAttribute === "function"
      ? target.getAttribute("role")
      : null;
  if (role && INTERACTIVE_ROLES.has(role)) {
    return true;
  }

  if (
    typeof target.closest === "function" &&
    target.closest(
      "#sidebar-panels-root, [data-radix-popper-content-wrapper], [role='listbox'], [role='dialog']"
    )
  ) {
    return true;
  }

  return false;
}

function isTargetHtmlElement(
  element: EventTarget | null
): element is HTMLElement {
  return element !== null;
}

function getConfigsToCopy(paths: string[], editorContext: EditorContextType) {
  const sortedPaths = [...paths].sort(preOrderPathComparator("ascending"));
  return sortedPaths.map((path) => {
    const config = dotNotationGet(editorContext.form.values, path);
    return duplicateConfig(config, editorContext);
  });
}

function canHandleCopyPaste(focusedFields: string[], event: ClipboardEvent) {
  const notInsideInputElement = !(
    isTargetInputElement(event.target) ||
    isTargetInputElement(document.activeElement)
  );

  const insideEditorIFrame = window.frameElement;
  const focusedFieldsSelected = isAnyFieldSelected(focusedFields);

  return notInsideInputElement && insideEditorIFrame && focusedFieldsSelected;
}

function isGlobalShortcut(event: KeyboardEvent): boolean {
  return GLOBAL_SHORTCUTS_KEYS.includes(event.key);
}

// FIXME: This is my mistake, because I was lazy at the beginning and it was easier for me to introduce changes
// by assuming that non empty array with empty string means no fields selected.
// IMO this is stupid and can lead to confusion.
function isAnyFieldSelected(focusedFields: string[]) {
  return focusedFields.length > 0 && focusedFields[0] !== "";
}

export { useEditorGlobalKeyboardShortcuts };
