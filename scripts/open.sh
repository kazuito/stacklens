#!/usr/bin/env bash
sites=(
  nextjs.org
  ui.shadcn.com
  mrbeast.store
  t3.codes
  rollbar.com/blog
  www.docker.com
)
(($#)) && sites=("$@")
open "${sites[@]/#/https://}"
