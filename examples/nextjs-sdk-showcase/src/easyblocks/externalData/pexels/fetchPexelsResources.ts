import type {
  RequestedExternalData,
  ExternalData,
} from "@lololabs/easyblocks-core";
import { MOCK_ASSETS } from "../mockMedia/mockAssets";
import type { ImageSrc, VideoSrc } from "../types";
import {
  PEXELS_IMAGE_WIDGET_ID,
  PEXELS_VIDEO_WIDGET_ID,
  pexelsApiFetch,
} from "./pexelsShared";

const FALLBACK_IMAGE = MOCK_ASSETS.find((a) => !a.isVideo)!;

function makeFallbackImage(alt: string): ImageSrc {
  const width = FALLBACK_IMAGE.width ?? 1581;
  const height = FALLBACK_IMAGE.height ?? 2370;
  return {
    alt,
    aspectRatio: width / height,
    mimeType: FALLBACK_IMAGE.mimeType,
    srcset: [{ h: height, w: width, url: FALLBACK_IMAGE.url }],
    url: FALLBACK_IMAGE.url,
  };
}

export async function fetchPexelsResources(
  externalData: RequestedExternalData
): Promise<ExternalData> {
  const pexelsPhotoResources = Object.entries(externalData).filter(
    ([, resource]) =>
      resource.widgetId === PEXELS_IMAGE_WIDGET_ID && resource.id !== null
  );

  const pexelsVideoResources = Object.entries(externalData).filter(
    ([, resource]) =>
      resource.widgetId === PEXELS_VIDEO_WIDGET_ID && resource.id !== null
  );

  if (pexelsPhotoResources.length === 0 && pexelsVideoResources.length === 0) {
    return {};
  }

  const photos = await Promise.all(
    pexelsPhotoResources.map(async ([, resource]) => {
      try {
        const res = await pexelsApiFetch(`/v1/photos/${resource.id}`);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })
  );

  const videos = await Promise.all(
    pexelsVideoResources.map(async ([, resource]) => {
      try {
        const res = await pexelsApiFetch(`/videos/videos/${resource.id}`);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })
  );

  const photosResults = Object.fromEntries(
    pexelsPhotoResources.map(([id, inputResource], idx) => {
      const photo = photos[idx];
      if (!photo?.src?.large2x) {
        return [
          id,
          {
            type: "@easyblocks/image",
            value: makeFallbackImage(`Photo ${inputResource.id}`),
          },
        ];
      }

      const photoValue: ImageSrc = {
        alt: photo.alt,
        aspectRatio: photo.width / photo.height,
        mimeType: "image/jpeg",
        srcset: [
          {
            h: photo.height,
            url: photo.src.large2x,
            w: photo.width,
          },
        ],
        url: photo.src.large2x,
      };

      return [
        id,
        {
          type: "@easyblocks/image",
          value: photoValue,
        },
      ];
    })
  );

  const videosResults = Object.fromEntries(
    pexelsVideoResources.map(([id]) => {
      const video = videos.find(
        (v) => v && v.id?.toString() === externalData[id].id
      );

      if (!video?.video_files?.length) {
        return [
          id,
          {
            error: new Error("Video not found"),
          },
        ];
      }

      const hd =
        video.video_files.find(
          (f: { quality?: string }) => f.quality === "hd"
        ) ?? video.video_files[0];

      const videoValue: VideoSrc = {
        alt: String(video.id),
        aspectRatio: 1,
        url: hd.link,
      };

      return [
        id,
        {
          type: "video",
          value: videoValue,
        },
      ];
    })
  );

  return { ...photosResults, ...videosResults };
}
