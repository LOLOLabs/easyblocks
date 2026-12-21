import React, { Fragment, ReactElement } from "react";

export function RootSectionStack(props: {
  data: Array<ReactElement<any>>;
  ItemWrappers: Array<ReactElement<any>>;
}) {
  const { data, ItemWrappers: itemWrappers } = props;

  return (
    <Fragment>
      {data.map((Item, index) => {
        const ItemWrapper = itemWrappers[index];

        return (
          <ItemWrapper.type {...ItemWrapper.props} key={index}>
            <Item.type {...Item.props} />
          </ItemWrapper.type>
        );
      })}
    </Fragment>
  );
}
