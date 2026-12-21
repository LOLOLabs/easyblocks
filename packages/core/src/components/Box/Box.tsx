import React, { useMemo } from "react";
import { getBoxStyles } from "../../compiler/box";
import { Devices } from "../../types";

const boxStyles = {
  boxSizing: "border-box",
  minWidth: "0px",
  margin: 0,
  padding: 0,
  border: 0,
  listStyle: "none",
};

type BoxProps = {
  __compiled: any;
  __name?: string;
  devices: Devices;
  stitches: any;
  [key: string]: any;
};

const baseBoxClassCache = new WeakMap<object, string>();
const styleHashClassCache = new WeakMap<object, Map<string, string>>();

function getDevicesKey(devices: Devices): string {
  let key = "";
  for (let i = 0; i < devices.length; i++) {
    const d = devices[i];
    if (i > 0) key += ",";
    key += `${d.id}:${d.breakpoint ?? ""}`;
  }
  return key;
}

const Box = React.forwardRef<HTMLElement, BoxProps>((props, ref) => {
  /**
   * passedProps - the props given in component code like <MyBox data-id="abc" /> (data-id is in passedProps)
   * restProps - the props given by Shopstory (like from actionWrapper)
   *
   * They are merged into "realProps".
   *
   * I know those names sucks, this needs to be cleaned up.
   */

  const { __compiled, __name, passedProps, devices, stitches, ...restProps } =
    props;

  const { __as, ...styles } = __compiled;
  const realProps = { ...restProps, ...passedProps };

  const { as, itemWrappers, className, ...restPassedProps } = realProps;

  const { boxClassName, componentClassName } = useMemo(() => {
    let cachedBase = baseBoxClassCache.get(stitches);
    if (!cachedBase) {
      cachedBase = stitches.css(boxStyles)().toString();
      baseBoxClassCache.set(stitches, cachedBase!);
    }

    const styleHash = styles.__hash;
    if (styleHash !== undefined && styleHash !== null && styleHash !== "") {
      let hashMap = styleHashClassCache.get(stitches);
      if (!hashMap) {
        hashMap = new Map<string, string>();
        styleHashClassCache.set(stitches, hashMap);
      }

      const cacheKey = `${styleHash}|${getDevicesKey(devices)}`;
      let cachedComponentClass = hashMap.get(cacheKey);
      if (!cachedComponentClass) {
        const correctedStyles = getBoxStyles(
          JSON.parse(JSON.stringify(styles)),
          devices
        );
        cachedComponentClass = stitches.css(correctedStyles)().toString();
        hashMap.set(cacheKey, cachedComponentClass!);
      }

      return {
        boxClassName: cachedBase,
        componentClassName: cachedComponentClass,
      };
    }

    /**
     * Why parse+stringify?
     *
     * Because if we remove them some nested objects in styles (like media queries etc) don't work (although they exist in the object).
     * Why? My bet is this: Stitches uses CSSOM to inject styles. Maybe (for some weird reason, maybe even browser bug) if some part of the object is not in iframe scope but in parent window scope then it's somehow ignored? Absolutely no idea right now, happy this works.
     */
    const correctedStyles = getBoxStyles(
      JSON.parse(JSON.stringify(styles)),
      devices
    );

    const generateClassName = stitches.css(correctedStyles);

    return {
      boxClassName: cachedBase,
      componentClassName: generateClassName().toString(),
    };
  }, [styles.__hash, stitches, devices]);

  return React.createElement(
    as || __as || "div",
    {
      ref,
      ...restPassedProps,
      className: [boxClassName, componentClassName, className]
        .filter(Boolean)
        .join(" "),
      "data-testid": __name,
    },
    props.children
  );
});

export { Box };
