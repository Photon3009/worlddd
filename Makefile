.PHONY: dev build start install clean help

EXAMPLE_DIR = examples/lingbot
PORT = 3005

help:
	@echo "Available commands:"
	@echo "  make install    - Install dependencies for lingbot example"
	@echo "  make dev        - Run lingbot in development mode (port $(PORT))"
	@echo "  make build      - Build lingbot for production"
	@echo "  make start      - Run lingbot in production mode (port $(PORT))"
	@echo "  make clean      - Clean build artifacts"

install:
	@echo "Installing dependencies with pnpm..."
	cd $(EXAMPLE_DIR) && pnpm install --ignore-scripts

dev:
	@echo "Starting development server on port $(PORT) with pnpm..."
	cd $(EXAMPLE_DIR) && pnpm dev -p $(PORT)

build:
	@echo "Building for production with pnpm..."
	cd $(EXAMPLE_DIR) && pnpm build

start:
	@echo "Starting production server on port $(PORT) with pnpm..."
	cd $(EXAMPLE_DIR) && pnpm start -p $(PORT)

clean:
	@echo "Cleaning build artifacts..."
	cd $(EXAMPLE_DIR) && rm -rf .next node_modules
