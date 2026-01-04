COMPOSE = ./src/docker-compose.yml
CMD = docker compose
DB_DIR = ~/data/db
UPLOADS_DIR = ~/data/uploads

up:
	mkdir -p $(DB_DIR)
	mkdir -p $(UPLOADS_DIR)
	$(CMD) -f $(COMPOSE) up -d --build

down:
	$(CMD) -f $(COMPOSE) down --rmi all --volumes

re: down up

logs:
	$(CMD) -f $(COMPOSE) logs -f

clean: down
	rm -rf $(DB_DIR)/*
	rm -rf $(UPLOADS_DIR)/*
	docker system prune -a -f

help:
	@echo "Available targets:"
	@echo "  up      - Build and start containers"
	@echo "  down    - Stop and remove containers"
	@echo "  re      - Restart containers"
	@echo "  logs    - View container logs"
	@echo "  clean   - Clean up Docker resources"

.PHONY: up down logs clean re help
# .SILENT:
