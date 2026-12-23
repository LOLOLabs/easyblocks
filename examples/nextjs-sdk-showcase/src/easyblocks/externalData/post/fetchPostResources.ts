import type {
  ExternalData,
  RequestedExternalData,
} from "@lololabs/easyblocks-core";
import { getPostById, postToDynamicCollectionItem } from "@/data/posts";
import { POST_WIDGET_ID } from "./postShared";

export async function fetchPostResources(
  resources: RequestedExternalData
): Promise<ExternalData> {
  const postResources = Object.entries(resources).filter(
    ([, resource]) => resource.widgetId === POST_WIDGET_ID
  );

  if (postResources.length === 0) {
    return {};
  }

  const result: Record<string, ExternalData[string] | undefined> = {};

  for (const [fieldId, resource] of postResources) {
    if (resource.id === null) {
      result[fieldId] = undefined;
      continue;
    }

    const post = getPostById(String(resource.id));
    if (!post) {
      result[fieldId] = {
        error: new Error(`Couldn't fetch post with id: ${resource.id}`),
      };
      continue;
    }

    result[fieldId] = {
      type: "object",
      value: postToDynamicCollectionItem(post).data,
    };
  }

  return result as ExternalData;
}
