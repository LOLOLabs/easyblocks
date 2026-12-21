import React, { ReactElement } from "react";

function Stack(props: {
  StackContainer: ReactElement<any>;
  Items: Array<ReactElement<any>>;
  outerItemWrappers: Array<ReactElement<any>>;
  innerItemWrappers: Array<ReactElement<any>>;
}) {
  const { StackContainer, Items, outerItemWrappers, innerItemWrappers } = props;

  return (
    <StackContainer.type {...StackContainer.props}>
      {Items.map((Item, index) => {
        const StackItemOuter = outerItemWrappers[index];
        const StackItemInner = innerItemWrappers[index];

        return (
          <StackItemOuter.type {...StackItemOuter.props} key={index}>
            <StackItemInner.type {...StackItemInner.props}>
              <Item.type {...Item.props} />
            </StackItemInner.type>
          </StackItemOuter.type>
        );
      })}
    </StackContainer.type>
  );
}

export { Stack };
