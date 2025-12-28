COMPOSE = ./src/docker-compose.yml
CMD = docker compose


up:
	$(CMD) -f $(COMPOSE) up -d --build

down:
	$(CMD) -f $(COMPOSE) down --rmi all

re: down up

logs:
	$(CMD) -f $(COMPOSE) logs -f

clean: down
	docker volume prune -f
	docker system prune --volumes -a -f

help:
	@echo "Available targets:"
	@echo "	up      - Build and start containers"
	@echo "	down    - Stop and remove containers"
	@echo "	re      - Restart containers"
	@echo "	logs    - View container logs"
	@echo "	clean   - Clean up Docker resources"

.PHONY: up down logs clean re help
.SILENT:
