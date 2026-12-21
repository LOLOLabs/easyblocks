import React, { ReactElement } from "react";

function ButtonGroup(props: {
  ButtonsContainer: ReactElement<any>;
  Buttons: Array<ReactElement<any>>;
}) {
  const { ButtonsContainer, Buttons } = props;

  return (
    <ButtonsContainer.type {...ButtonsContainer.props}>
      {Buttons.map((Button, index) => (
        <Button.type {...Button.props} key={index} />
      ))}
    </ButtonsContainer.type>
  );
}

export { ButtonGroup };
