# Commands

## Reset database

docker compose exec app npx prisma migrate reset --force

## Bootstrap

curl -X POST http://localhost:8080/api/sync?type=bootstrap -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="

## Pulse sync (gets levels AND updates is_cadet)

curl -X POST http://localhost:8080/api/sync?type=pulse -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="

## Coalition sync (gets both coalitions)

curl -X POST http://localhost:8080/api/sync?type=coalitions -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="

## Check Fix

docker compose exec db psql -U kraken -d kraken -c "
  SELECT 
    login, 
    is_cadet,
    cadet_level,
    piscine_level,
    coalition_cadet,
    coalition_piscine
  FROM \"Student\" 
  WHERE login = 'aomont';"


## Run coalition sync only
curl -X POST http://localhost:8080/api/sync?type=coalitions \
  -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="

## Run pulse sync for levels only
curl -X POST http://localhost:8080/api/sync?type=pulse \
  -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="

## Run both in sequence
curl -X POST http://localhost:8080/api/sync?type=pulse \
  -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4=" && \
curl -X POST http://localhost:8080/api/sync?type=coalitions \
  -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="


## Student Rooster

```bash
curl -X POST http://localhost:8080/api/sync?type=init -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="
```

## Sync levels manually (only when you want)

```bash
curl -X POST http://localhost:8080/api/sync?type=pulse -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="
```

## Sync coalitions manually (one-time)

```bash
curl -X POST http://localhost:8080/api/sync?type=coalitions -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="
```

## Sync projects catalog (one-time)

```bash
curl -X POST http://localhost:8080/api/sync?type=projects -H "x-sync-secret: 8L4dvrzoSyTMEyMK2OeQjYFBVXX4owujZpFyal43Yl4="
```

## Launch Prisma Studio
```bash
DATABASE_URL="postgresql://kraken:kraken@localhost:5432/kraken" npx prisma studio
```