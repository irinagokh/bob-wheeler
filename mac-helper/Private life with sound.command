#!/bin/bash
# Double-click: its own life plays one scene after another, with sound. The helper must already be running.
curl -sf -d show http://127.0.0.1:47823/life && echo "Done: one scene after another, with sound." || echo "Start My helper first, then try again."
