#!/usr/bin/with-contenv bashio
bashio::log.info "Démarrage de Meanwhile"
exec node /app/server.js
