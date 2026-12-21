import { deepCompare } from "./deepCompare";

test("returns false for not deeply equal objects", () => {
  expect(
    deepCompare(
      {
        a: 1,
        b: 22,
        c: {
          d: 3,
          e: 55,
          f: {
            g: 6,
            h: 77,
          },
        },
      },
      {
        a: 1,
        b: 2,
        c: {
          d: 3,
          e: 5,
          f: {
            g: 6,
            h: 7,
          },
        },
      }
    )
  ).toBe(false);
});

test("returns true for deeply equal objects", () => {
  expect(
    deepCompare(
      {
        a: 1,
        b: 2,
        c: {
          d: 3,
          e: 5,
          f: {
            g: 6,
            h: 7,
          },
        },
      },
      {
        a: 1,
        b: 2,
        c: {
          d: 3,
          e: 5,
          f: {
            g: 6,
            h: 7,
          },
        },
      }
    )
  ).toBe(true);
});

test("returns true for deeply equal objects with keys in different order", () => {
  expect(
    deepCompare(
      {
        b: 2,
        a: 1,
        c: {
          f: {
            g: 6,
            h: 7,
          },
          d: 3,
          e: 5,
        },
      },
      {
        a: 1,
        b: 2,
        c: {
          d: 3,
          e: 5,
          f: {
            g: 6,
            h: 7,
          },
        },
      }
    )
  ).toBe(true);
});

test("handles identical references, nulls, undefined keys, and arrays", () => {
  const shared = { nested: [1, { x: "a" }] };
  expect(deepCompare(shared, shared)).toBe(true);
  expect(deepCompare({ a: 1, b: undefined }, { a: 1 })).toBe(true);
  expect(deepCompare({ a: 1, b: null }, { a: 1, b: null })).toBe(true);
  expect(deepCompare({ a: 1, b: null }, { a: 1 })).toBe(false);
  expect(deepCompare({ arr: [1, 2, 3] }, { arr: [1, 2, 3] })).toBe(true);
  expect(deepCompare({ arr: [1, 2, 3] }, { arr: [1, 3, 2] })).toBe(false);
  expect(deepCompare({ arr: [1, 2] }, { arr: [1, 2, 3] })).toBe(false);
  expect(deepCompare({ n: NaN }, { n: NaN })).toBe(true);
});
