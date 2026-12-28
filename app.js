const express = require("express");
const os = require("os");

const app = express();
let visits = 0;

app.get("/", (req, res) => {
  visits++;
  res.send(`<h1>Hello from GCP</h1><p>Visits since start: ${visits}</p><p>Host: ${os.hostname()}</p>`);
});

app.get("/health", (req, res) => res.send("ok"));

app.listen(3000, "127.0.0.1", () => console.log("listening on 127.0.0.1:3000"));