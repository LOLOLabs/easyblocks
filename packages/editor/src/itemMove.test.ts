import { resolveItemMove } from "./utils/resolveItemMove";

const testDefinitions: any = {
  components: [
    {
      id: "pageRoot",
      type: "root",
      schema: [
        {
          prop: "data",
          type: "component-collection",
          accepts: ["section"],
        },
      ],
    },
    {
      id: "section",
      type: "section",
      schema: [
        {
          prop: "cards",
          type: "component-collection",
          accepts: ["card"],
        },
        {
          prop: "otherCards",
          type: "component-collection",
          accepts: ["card"],
        },
        {
          prop: "buttons",
          type: "component-collection",
          accepts: ["button"],
        },
        {
          prop: "sections",
          type: "component-collection",
          accepts: ["section"],
        },
        {
          prop: "pinnedCard",
          type: "component-collection",
          accepts: ["specialCard"],
        },
        {
          prop: "heroCard",
          type: "component",
          accepts: ["card"],
        },
      ],
    },
    {
      id: "card",
      type: "card",
      schema: [],
    },
    {
      id: "specialCard",
      type: ["card", "featured"],
      schema: [],
    },
    {
      id: "button",
      type: "button",
      schema: [],
    },
  ],
};

function createBaseFormValues() {
  return {
    _id: "root",
    _component: "pageRoot",
    data: [
      {
        _id: "sec0",
        _component: "section",
        cards: [
          { _id: "c0", _component: "card" },
          { _id: "c1", _component: "card" },
        ],
        otherCards: [{ _id: "oc0", _component: "card" }],
        buttons: [{ _id: "b0", _component: "button" }],
        sections: [],
      },
      {
        _id: "sec1",
        _component: "section",
        cards: [],
        otherCards: [],
        buttons: [],
        sections: [
          {
            _id: "nestedSec0",
            _component: "section",
            cards: [],
            otherCards: [],
            buttons: [],
            sections: [],
          },
        ],
      },
    ],
  };
}

describe("resolveItemMove", () => {
  it("returns reorder for same-collection drop", () => {
    const plan = resolveItemMove({
      fromPath: "data.0.cards.0",
      toPath: "data.0.cards.1",
      formValues: createBaseFormValues(),
      definitions: testDefinitions,
    });

    expect(plan).toEqual({
      kind: "reorder",
      collectionPath: "data.0.cards",
      fromIndex: 0,
      toIndex: 1,
      nextFocusPath: "data.0.cards.1",
    });
  });

  it("handles same-parent DIFFERENT-field drop as cross-collection move instead of reorder", () => {
    const plan = resolveItemMove({
      fromPath: "data.0.cards.0",
      toPath: "data.0.otherCards.0",
      placement: "after",
      formValues: createBaseFormValues(),
      definitions: testDefinitions,
    });

    expect(plan.kind).toBe("move");
    expect(plan).toEqual({
      kind: "move",
      fromPath: "data.0.cards.0",
      targetParentTemplateId: "section",
      targetFieldName: "otherCards",
      insertionPath: "data.0.otherCards",
      insertionIndex: 1,
      adjustedFromPath: "data.0.cards.0",
      finalFocusPath: "data.0.otherCards.1",
    });
  });

  it("rejects same-parent different-field drop when target accepts incompatible types", () => {
    const plan = resolveItemMove({
      fromPath: "data.0.cards.0",
      toPath: "data.0.buttons.0",
      formValues: createBaseFormValues(),
      definitions: testDefinitions,
    });

    expect(plan).toEqual({ kind: "noop" });
  });

  it("returns noop for self-drop and ancestor-into-descendant drop", () => {
    const formValues = createBaseFormValues();

    expect(
      resolveItemMove({
        fromPath: "data.0",
        toPath: "data.0",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "data.0",
        toPath: "data.0.cards.0",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "data.0",
        toPath: "data.0.sections",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });
  });

  it("returns noop when dropping an incompatible component into a restricted collection", () => {
    const formValues = createBaseFormValues();

    // card dropped into root data (accepts only "section")
    expect(
      resolveItemMove({
        fromPath: "data.0.cards.0",
        toPath: "data.1",
        placement: "before",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    // button dropped into cards placeholder (accepts only "card")
    expect(
      resolveItemMove({
        fromPath: "data.0.buttons.0",
        toPath: "data.1.cards",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });
  });

  it("accepts component matching by id in accepts list", () => {
    const formValues = createBaseFormValues();
    (formValues.data[0].cards as any[]).push({
      _id: "sc0",
      _component: "specialCard",
    });
    (formValues.data[0] as any).pinnedCard = [];

    const plan = resolveItemMove({
      fromPath: "data.0.cards.2",
      toPath: "data.0.pinnedCard",
      formValues,
      definitions: testDefinitions,
    });

    expect(plan).toEqual({
      kind: "move",
      fromPath: "data.0.cards.2",
      targetParentTemplateId: "section",
      targetFieldName: "pinnedCard",
      insertionPath: "data.0.pinnedCard",
      insertionIndex: 0,
      adjustedFromPath: "data.0.cards.2",
      finalFocusPath: "data.0.pinnedCard.0",
    });
  });

  it("shifts adjustedFromPath properly when inserting before fromPath in an ancestor branch", () => {
    const formValues = createBaseFormValues();

    // Move nested section data.1.sections.0 before data.0
    const plan = resolveItemMove({
      fromPath: "data.1.sections.0",
      toPath: "data.0",
      placement: "before",
      formValues,
      definitions: testDefinitions,
    });

    expect(plan).toEqual({
      kind: "move",
      fromPath: "data.1.sections.0",
      targetParentTemplateId: "pageRoot",
      targetFieldName: "data",
      insertionPath: "data",
      insertionIndex: 0,
      adjustedFromPath: "data.2.sections.0",
      finalFocusPath: "data.0",
    });
  });

  it("resolves root empty placeholder cleanly with insertionIndex 0", () => {
    const formValues = createBaseFormValues();

    const plan = resolveItemMove({
      fromPath: "data.1.sections.0",
      toPath: "data",
      formValues,
      definitions: testDefinitions,
    });

    expect(plan).toEqual({
      kind: "move",
      fromPath: "data.1.sections.0",
      targetParentTemplateId: "pageRoot",
      targetFieldName: "data",
      insertionPath: "data",
      insertionIndex: 0,
      adjustedFromPath: "data.2.sections.0",
      finalFocusPath: "data.0",
    });
  });

  it("resolves nested empty placeholder cleanly with insertionIndex 0", () => {
    const formValues = createBaseFormValues();

    const plan = resolveItemMove({
      fromPath: "data.0.cards.0",
      toPath: "data.1.cards",
      formValues,
      definitions: testDefinitions,
    });

    expect(plan).toEqual({
      kind: "move",
      fromPath: "data.0.cards.0",
      targetParentTemplateId: "section",
      targetFieldName: "cards",
      insertionPath: "data.1.cards",
      insertionIndex: 0,
      adjustedFromPath: "data.0.cards.0",
      finalFocusPath: "data.1.cards.0",
    });
  });

  it("returns noop without throwing for invalid or missing paths", () => {
    const formValues = createBaseFormValues();

    expect(
      resolveItemMove({
        fromPath: "",
        toPath: "data.0",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "data.0.cards.99",
        toPath: "data.1.cards",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "nonexistent.0.foo.1",
        toPath: "also.missing.2",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "data.0.cards.0",
        toPath: "data.0.heroCard",
        formValues,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });

    expect(
      resolveItemMove({
        fromPath: "data.0.cards.0",
        toPath: "data.1.cards",
        formValues: undefined,
        definitions: testDefinitions,
      })
    ).toEqual({ kind: "noop" });
  });
});
