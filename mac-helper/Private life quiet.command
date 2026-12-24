#!/bin/bash
# Double-click: its own life plays sound only when you tap. The helper must already be running.
curl -sf -d quiet http://127.0.0.1:47823/life && echo "Done: sound only when you tap." || echo "Start My helper first, then try again."
