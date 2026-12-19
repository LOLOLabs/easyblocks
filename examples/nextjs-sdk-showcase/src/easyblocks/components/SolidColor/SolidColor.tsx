import React, { ReactElement } from "react";

function SolidColor(props: { Root: ReactElement<any> }) {
  const { Root } = props;
  return <Root.type {...Root.props} />;
}

export { SolidColor };
