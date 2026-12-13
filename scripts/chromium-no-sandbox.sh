#!/bin/sh
# Chromium wrapper for headless tools that run as root in the cloud container.
exec /opt/pw-browsers/chromium --no-sandbox "$@"
