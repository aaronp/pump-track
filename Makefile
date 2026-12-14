.PHONY: dev test build serve

PORT ?= 3000

node_modules: package.json
	bun install
	@touch node_modules

# Play the page with hot reload; also serves /nano.json and /module.js, so Install in nano works locally.
dev: node_modules
	bun scripts/dev.ts $(PORT)

test: node_modules
	bun test ./test

# dist/: the GitHub Pages site, with module.js and nano.json for nano.
build: node_modules
	bun scripts/build.ts

# Serve dist/ as Pages would (CORS open, so a nano host can import http://localhost:$(PORT)/nano.json).
serve: build
	bun scripts/serve.ts $(PORT)
