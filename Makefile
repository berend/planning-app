.PHONY: run build test

run:
	pnpm install --frozen-lockfile
	pnpm dev

build:
	pnpm install --frozen-lockfile
	pnpm build

test:
	pnpm test
