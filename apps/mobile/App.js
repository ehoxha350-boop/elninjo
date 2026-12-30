// apps/mobile/App.js
import React from "react";
import { GitHubBackend } from "@yourorg/delta-storage/backends/github";
import { StorageScreen } from "./src/screens/StorageScreen";
import { useStorage } from "./src/hooks/useStorage";

export default function App() {
  const backend = new GitHubBackend({
    owner: "your-org",
    repo: "media-storage",
    branch: "main",
    token: process.env.EXPO_PUBLIC_GITHUB_TOKEN,
    pathPrefix: "delta-storage/",
  });
  // Pass backend into your screen via context or props
  return <StorageScreen />;
}
