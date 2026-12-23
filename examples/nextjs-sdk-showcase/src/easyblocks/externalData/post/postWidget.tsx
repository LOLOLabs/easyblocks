"use client";

import type { Widget, WidgetComponentProps } from "@lololabs/easyblocks-core";
import { SimplePicker } from "@lololabs/easyblocks-design-system";
import { getAllPosts, getPostById } from "@/data/posts";
import { POST_WIDGET_ID } from "./postShared";

export const postWidget: Widget = {
  id: POST_WIDGET_ID,
  label: "Blog Post",
};

export function PostPicker({ id, onChange }: WidgetComponentProps<string>) {
  return (
    <SimplePicker
      value={id}
      onChange={onChange}
      getItems={async (query) => {
        const posts = getAllPosts({ query, includeDrafts: true });
        return posts.map((post) => ({
          id: post.id,
          title: post.title,
          thumbnail: post.coverImage.url,
        }));
      }}
      getItemById={async (postId) => {
        const post = getPostById(postId);
        if (!post) {
          throw new Error(`Couldn't find post with id: ${postId}`);
        }
        return {
          id: post.id,
          title: post.title,
          thumbnail: post.coverImage.url,
        };
      }}
      placeholder="Pick a blog post"
    />
  );
}
