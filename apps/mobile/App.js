// apps/mobile/App.js
import React from "react";
import { GitHubBackend } from "../../delta-storage/src/backends/github.js";
import StorageScreen from "./src/screens/StorageScreen";

export default function App() {
  const backend = new GitHubBackend({
    owner: "your-org",
    repo: "media-storage",
    branch: "main",
    token: process.env.EXPO_PUBLIC_GITHUB_TOKEN,
    pathPrefix: "delta-storage/",
  });
  return <StorageScreen backend={backend} />;
}
