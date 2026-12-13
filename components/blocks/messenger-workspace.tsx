"use client";

import { useState } from "react";
import {
  CourseMessenger,
  type ConversationPost,
} from "../motion/course-messenger";
import { ownPost } from "../motion/message-thread";
import { studioReactions, toggleReaction } from "../motion/message-reactions";

type Feed = Record<string, ConversationPost[]>;
const empty = studioReactions.map((reaction) => ({
  ...reaction,
  count: 0,
  mine: false,
}));

export default function MessengerWorkspace({
  initial = {},
}: {
  initial?: Feed;
}) {
  const [messages, setMessages] = useState(initial);
  function update(
    channel: string,
    change: (posts: ConversationPost[]) => ConversationPost[],
  ) {
    setMessages((feed) => ({
      ...feed,
      [channel]: change(feed[channel] ?? []),
    }));
  }
  return (
    <CourseMessenger
      messages={messages}
      workspace="Takt"
      onSend={(channel, text, parentId) => {
        const message = ownPost(text);
        update(channel, (posts) =>
          parentId === undefined
            ? [...posts, message]
            : posts.map((post) =>
                post.id !== parentId
                  ? post
                  : { ...post, replies: [...(post.replies ?? []), message] },
              ),
        );
      }}
      onToggleReaction={(channel, id, emoji) => {
        update(channel, (posts) =>
          posts.map((post) =>
            post.id !== id
              ? post
              : {
                  ...post,
                  reactions: toggleReaction(post.reactions ?? empty, emoji),
                },
          ),
        );
      }}
    />
  );
}
