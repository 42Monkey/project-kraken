# ============================================================================
# KRAKEN
# ============================================================================

NAME        = kraken
COMPOSE     = docker compose
SSL_DIR     = ./nginx/ssl
SSL_CERT    = $(SSL_DIR)/cert.pem
SSL_KEY     = $(SSL_DIR)/key.pem

SYNC_SECRET = 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4=
SYNC_URL    = http://localhost:8080/api/sync
SYNC_HDR    = -H "x-sync-secret: $(SYNC_SECRET)"

# ============================================================================
# COLORS
# ============================================================================

GREEN   = \033[1;32m
RED     = \033[1;31m
YELLOW  = \033[1;33m
BLUE    = \033[1;34m
CYAN    = \033[1;36m
MAGENTA = \033[1;35m
RESET   = \033[0m

# ============================================================================
# MAIN COMMANDS
# ============================================================================

.PHONY: all up down re build logs ps status watch \
        migrate reset studio generate \
        sync-init sync-bootstrap sync-pulse sync-coalitions sync-projects \
        clean fclean help

all: up

up:
	@echo "$(BLUE)🐙 Launching Project Kraken...$(RESET)"
	@$(COMPOSE) up -d --build
	@echo ""
	@echo "  App        $(CYAN)http://localhost:8080$(RESET)"
	@echo "  API        $(CYAN)http://localhost:8080/api$(RESET)"
	@echo ""
	@echo "$(GREEN)✅ Containers running$(RESET)"
	@echo ""

down:
	@$(COMPOSE) down

re: down up

build:
	@$(COMPOSE) up -d --build

start:
	@$(COMPOSE) start

stop:
	@$(COMPOSE) stop

restart: stop start

# ============================================================================
# MONITORING
# ============================================================================

status:
	@echo ""
	@echo "$(BLUE)━━━ Project Kraken Dashboard ━━━$(RESET)"
	@echo ""
	@echo "$(YELLOW)🌿 GIT CONTEXT$(RESET)"
	@echo "  Branch       $$(git branch --show-current 2>/dev/null || echo 'N/A')"
	@echo "  Last Commit  $$(git log -1 --format='%h %s (%ar)' 2>/dev/null || echo 'N/A')"
	@echo ""
	@echo "$(YELLOW)🐳 CONTAINER STATUS$(RESET)"
	@docker ps --filter "name=kraken" --format "  {{.Names}}\t{{.Status}}" 2>/dev/null || echo "  No containers running"
	@echo ""
	@echo "$(YELLOW)📈 RESOURCE USAGE$(RESET)"
	@docker stats --no-stream --format "  {{.Name}}\tCPU {{.CPUPerc}} | MEM {{.MemUsage}}" 2>/dev/null
	@echo ""
	@echo "$(YELLOW)📡 CONNECTIVITY$(RESET)"
	@echo "  App          $(CYAN)http://localhost:8080$(RESET)"
	@echo "  API          $(CYAN)http://localhost:8080/api$(RESET)"
	@echo ""
	@echo "$(YELLOW)📡 API TRAFFIC (Last Hour)$(RESET)"
	@docker logs kraken-app-1 2>&1 | grep -c "GET /v2/" || echo "0"
	@echo ""
	@days_left=$$(( ($$(date -d "2026-05-03" +%s) - $$(date +%s)) / 86400 )); \
	printf "$(YELLOW)⏳ DEADLINE$(RESET)   $(MAGENTA)%d days remaining$(RESET) until May 30, 2026 🐒\n\n" $$days_left

watch:
	@watch -c -n 2 make status

# ============================================================================
# LOGS
# ============================================================================

logs:
	@$(COMPOSE) logs -f

logs-app:
	@$(COMPOSE) logs -f app

logs-db:
	@$(COMPOSE) logs -f db

logs-nginx:
	@$(COMPOSE) logs -f nginx

ps:
	@$(COMPOSE) ps

# ============================================================================
# DATABASE & PRISMA
# ============================================================================

migrate:
	@echo "$(BLUE)🔄 Running migrations...$(RESET)"
	@$(COMPOSE) exec app npx prisma migrate dev
	@echo "$(GREEN)✅ Migrations applied$(RESET)"

reset:
	@echo "$(RED)🧨 Resetting database...$(RESET)"
	@$(COMPOSE) exec app npx prisma migrate reset --force
	@echo "$(GREEN)✅ Database reset$(RESET)"

generate:
	@echo "$(BLUE)⚙️  Generating Prisma client...$(RESET)"
	@$(COMPOSE) exec app npx prisma generate
	@echo "$(GREEN)✅ Client generated$(RESET)"

studio:
	@echo "$(BLUE)🎨 Launching Prisma Studio...$(RESET)"
	@DATABASE_URL="postgresql://kraken:kraken@localhost:5432/kraken" npx prisma studio

# ============================================================================
# SYNC COMMANDS
# ============================================================================

sync-init:
	@echo "$(BLUE)🔄 Student roster init...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=init" $(SYNC_HDR)
	@echo ""

sync-bootstrap:
	@echo "$(BLUE)🔄 Bootstrap sync...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=bootstrap" $(SYNC_HDR)
	@echo ""

sync-pulse:
	@echo "$(BLUE)🔄 Pulse sync (levels + cadet status)...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=pulse" $(SYNC_HDR)
	@echo ""

sync-coalitions:
	@echo "$(BLUE)🔄 Coalition sync...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=coalitions" $(SYNC_HDR)
	@echo ""

sync-projects:
	@echo "$(BLUE)🔄 Projects catalog sync...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=projects" $(SYNC_HDR)
	@echo ""

sync-scale-teams:
	@echo "$(BLUE)🔄 Scale Teams (Peer Reviews) sync...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=scale-teams" $(SYNC_HDR)
	@echo ""

sync-update:
	@echo "$(BLUE)🔄 Sync new users (skip existing)...$(RESET)"
	@curl -X POST "$(SYNC_URL)?type=sync-new-users" $(SYNC_HDR)
	@echo ""

# ============================================================================
# CLEANUP
# ============================================================================

clean:
	@echo "$(YELLOW)🧹 Cleaning volumes and unused resources...$(RESET)"
	@$(COMPOSE) down -v
	@docker system prune -f
	@echo "$(GREEN)✅ Cleaned$(RESET)"

fclean:
	@echo "$(RED)💥 Full factory reset...$(RESET)"
	@$(COMPOSE) down --rmi all -v --remove-orphans
	@docker system prune -af
	@echo "$(GREEN)✅ Everything wiped$(RESET)"

# ============================================================================
# HELP
# ============================================================================

help:
	@echo "$(GREEN)⚡ Kraken Quick Commands$(RESET)"
	@echo ""
	@echo "$(YELLOW)🚀 START$(RESET)"
	@echo "  make              - Launch everything"
	@echo "  make up           - Start containers (with build)"
	@echo "  make start        - Start existing containers"
	@echo "  make stop         - Stop containers"
	@echo "  make down         - Stop and remove containers"
	@echo "  make restart      - Stop then start"
	@echo "  make re           - Full rebuild"
	@echo ""
	@echo "$(YELLOW)📊 MONITOR$(RESET)"
	@echo "  make status       - Show live dashboard"
	@echo "  make watch        - Auto-refresh dashboard every 2s"
	@echo "  make ps           - Container status"
	@echo "  make logs         - Follow all logs"
	@echo "  make logs-app     - Follow app logs"
	@echo "  make logs-db      - Follow database logs"
	@echo "  make logs-nginx   - Follow nginx logs"
	@echo ""
	@echo "$(YELLOW)🗄️  DATABASE$(RESET)"
	@echo "  make migrate      - Run Prisma migrations"
	@echo "  make reset        - Reset database (force)"
	@echo "  make generate     - Regenerate Prisma client"
	@echo "  make studio       - Open Prisma Studio"
	@echo ""
	@echo "$(YELLOW)🔄 SYNC$(RESET)"
	@echo "  make sync-init        - Student roster init"
	@echo "  make sync-bootstrap   - Bootstrap sync"
	@echo "  make sync-pulse       - Levels + cadet status"
	@echo "  make sync-coalitions  - Coalition sync"
	@echo "  make sync-projects    - Projects catalog"
	@echo "  make sync-update      - Fetch newly registered users only"
	@echo ""
	@echo "$(YELLOW)🧹 CLEANUP$(RESET)"
	@echo "  make clean        - Remove containers & volumes"
	@echo "  make fclean       - Nuclear option (everything wiped)"
	@echo ""
