const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

const VIDEO_DIR = path.join(__dirname, "resources", "video");

app.use(express.static(__dirname));

app.get("/api/videos", (req, res) => {
  fs.readdir(VIDEO_DIR, (error, files) => {
    if (error) {
      if (error.code === "ENOENT") {
        return res.json([]);
      }

      console.error("Could not scan video directory:", error);
      return res.status(500).json({ error: "Could not scan videos" });
    }

    const supportedExtensions = [
      ".mp4", ".webm", ".ogg", ".mov", ".m4v"
    ];

    const videos = files
      .filter(file =>
        supportedExtensions.includes(path.extname(file).toLowerCase())
      )
      .sort((a, b) => a.localeCompare(b))
      .map(filename => ({
        filename,
        title: path.basename(filename, path.extname(filename))
          .replace(/[-_]/g, " "),
        url: "/resources/video/" + encodeURIComponent(filename)
      }));

    res.json(videos);
  });
});

app.listen(PORT, () => {
  console.log(`Related Film Journey running at http://localhost:${PORT}`);
});
