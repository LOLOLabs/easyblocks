import { NoCodeComponentProps } from "@lololabs/easyblocks-core";
import { ReactElement, useEffect } from "react";
import { VideoSrc } from "../../externalData/types";
import { VideoRenderer } from "./VideoRenderer";
import { useForceRerender } from "../../utils/useForceRerender";

export type VideoProps = NoCodeComponentProps & {
  image: VideoSrc | undefined;
  enablePlaybackControls: boolean;
  enableSoundControls: boolean;
  autoplay: boolean;
  Wrapper: ReactElement<any>;
  AspectRatioMaker: ReactElement<any>;
  NaturalAspectRatioMaker: ReactElement<any>;
  ImageWrapper: ReactElement<any>;
  ControlsContainer: ReactElement<any>;
  PlayButton: ReactElement<any>;
  PauseButton: ReactElement<any>;
  MuteButton: ReactElement<any>;
  UnmuteButton: ReactElement<any>;
  Video: ReactElement<any>;
};

function Video(props: VideoProps) {
  const {
    image: video,
    Wrapper,
    AspectRatioMaker,
    NaturalAspectRatioMaker,
    ImageWrapper,
  } = props;

  const { forceRerender } = useForceRerender();

  const naturalAspectRatioPaddingBottom = video
    ? `${(1 / video.aspectRatio) * 100}%`
    : "70%";

  useEffect(() => {
    const onResize = () => {
      forceRerender();
    };

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
    };
  });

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
        <VideoRenderer {...props} video={video} />
      </ImageWrapper.type>
    </Wrapper.type>
  );
}

export { Video };
