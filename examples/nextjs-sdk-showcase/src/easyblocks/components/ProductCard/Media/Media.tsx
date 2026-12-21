import { FC } from "react";
import { Image } from "./Image";
import type { MediaObject } from "@/data/shopify/types";

const RATIOS: { [key: string]: number } = {
  landscape1: 0.42,
  landscape2: 0.64,
  landscape3: 0.7,
  landscape4: 0.85,
  square: 1,
  portrait1: 1.1,
  portrait2: 1.32,
};

type MediaRatio =
  | number
  | "landscape1"
  | "landscape2"
  | "landscape3"
  | "landscape4"
  | "square"
  | "portrait1"
  | "portrait2";

interface MediaProps {
  media: MediaObject;
  layout?: "fill" | "responsive";
  objectFit?: "cover" | "contain";
  ratio?: MediaRatio;
  place?: boolean;
  sizes?: string;
  isPaused?: boolean;
  priority?: boolean;
  displayOnMQ?: string;
}

export const Media: FC<MediaProps> = ({
  media,
  layout = "responsive",
  objectFit,
  ratio,
  sizes,
  priority,
}) => {
  const { mediaType } = media;

  if (ratio) {
    layout = "fill";
  }

  const mediaElement = (
    <>
      {mediaType === "video" && <div>Video container</div>}
      {mediaType === "image" && (
        <Image
          {...media.mediaObject}
          alt={media.mediaObject.alt ?? ""}
          layout={layout}
          priority={priority}
          objectFit={objectFit}
          sizes={sizes}
        />
      )}
    </>
  );

  if (ratio) {
    const numericRatio = typeof ratio === "string" ? RATIOS[ratio] : ratio;
    return (
      <div
        style={{
          position: "relative",
          paddingBottom: `${numericRatio * 100}%`,
        }}
      >
        {mediaElement}
      </div>
    );
  }

  return mediaElement;
};
