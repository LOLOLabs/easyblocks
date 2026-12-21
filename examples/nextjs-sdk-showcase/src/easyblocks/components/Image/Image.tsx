import { ReactElement } from "react";
import { ImageSrc } from "../../externalData/types";
import { ImageRenderer } from "./ImageRenderer";

type ImageProps = {
  image: ImageSrc | undefined;
  Wrapper: ReactElement<any>;
  AspectRatioMaker: ReactElement<any>;
  NaturalAspectRatioMaker: ReactElement<any>;
  ImageWrapper: ReactElement<any>;
};

export function Image(props: ImageProps) {
  const {
    image,
    Wrapper,
    AspectRatioMaker,
    NaturalAspectRatioMaker,
    ImageWrapper,
  } = props;

  const naturalAspectRatioPaddingBottom = image
    ? `${(1 / image.aspectRatio) * 100}%`
    : "70%";

  return (
    <Wrapper.type {...Wrapper.props}>
      <AspectRatioMaker.type
        {...AspectRatioMaker.props}
        style={{
          display:
            naturalAspectRatioPaddingBottom === undefined ? "block" : undefined,
        }}
      />

      <NaturalAspectRatioMaker.type
        {...NaturalAspectRatioMaker.props}
        style={{
          paddingBottom: naturalAspectRatioPaddingBottom,
        }}
      />

      <ImageWrapper.type {...ImageWrapper.props}>
        <ImageRenderer image={image} />
      </ImageWrapper.type>
    </Wrapper.type>
  );
}
