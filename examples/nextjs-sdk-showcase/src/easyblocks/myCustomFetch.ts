import { RequestedExternalData, ExternalData } from "@lololabs/easyblocks-core";
import { fetchPexelsResources } from "./externalData/pexels/fetchPexelsResources";
import { fetchProductResources } from "./externalData/product/fetchProductResources";
import { fetchPostResources } from "./externalData/post/fetchPostResources";
import { fetchMockImages } from "./externalData/mockMedia/fetchMockImages";
import { fetchMockVideos } from "./externalData/mockMedia/fetchMockVideos";

const createMyCustomFetch: () => (
  resources: RequestedExternalData
) => Promise<ExternalData> = () => async (resources) => {
  const [mockImages, mockVideos, pexelsImages, products, posts] =
    await Promise.all([
      fetchMockImages(resources),
      fetchMockVideos(resources),
      fetchPexelsResources(resources),
      fetchProductResources(resources),
      fetchPostResources(resources),
    ]);

  return {
    ...mockImages,
    ...mockVideos,
    ...pexelsImages,
    ...products,
    ...posts,
  };
};

export { createMyCustomFetch };
