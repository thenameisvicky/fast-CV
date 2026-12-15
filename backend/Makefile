.PHONY: up down migrate dev test
up:
	docker compose up -d --wait postgres rabbitmq
down:
	docker compose down
migrate:
	node --env-file=.env --enable-source-maps dist/src/infrastructure/storage/migrate.js
dev:
	npm run build && node --env-file=.env --disallow-code-generation-from-strings --enable-source-maps dist/server.js
test: up
	npm test
